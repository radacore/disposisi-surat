package actions

import (
	"context"
	"errors"
	"fmt"
	"strings"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/models"
)

var (
	ErrInvalidTransition  = errors.New("transisi status risalah tidak diizinkan pada tahap ini")
	ErrRevisionNoteNeeded = errors.New("catatan revisi wajib diisi saat mengembalikan risalah")
	ErrRecipientsNeeded   = errors.New("pilih minimal satu penerima risalah final")
)

func appendTracking(ctx context.Context, risalahID, userID int64, status string, catatan *string) error {
	entry := models.Tracking{
		RisalahID: risalahID,
		UserID:    userID,
		Status:    status,
		Catatan:   catatan,
		TglUpdate: date.Now(ctx),
	}
	return model.Create(ctx, &entry)
}

func SubmitDraft(ctx context.Context, notulis *models.User, judul string, tanggalRapat date.Date, filePath string) (models.RisalahRapat, error) {
	var created models.RisalahRapat

	err := db.Transaction(ctx, func(ctx context.Context) error {
		now := date.Now(ctx)
		risalah := models.RisalahRapat{
			UserID:       notulis.ID,
			Judul:        strings.TrimSpace(judul),
			TanggalRapat: tanggalRapat,
			FilePath:     filePath,
			Status:       models.StatusDraftDikirim,
			TglUpload:    now,
			UpdatedAt:    now,
		}
		if err := model.Create(ctx, &risalah); err != nil {
			return err
		}

		note := "Draf risalah rapat diunggah oleh Notulis."
		if err := appendTracking(ctx, risalah.ID, notulis.ID, models.StatusDraftDikirim, &note); err != nil {
			return err
		}

		pesan := fmt.Sprintf("Draf risalah masuk: \"%s\" menunggu verifikasi awal Kabag Fasilitasi.", risalah.Judul)
		if err := NotifyRole(ctx, models.RoleKabagFasilitasi, risalah.ID, pesan); err != nil {
			return err
		}

		created = risalah
		return nil
	})

	return created, err
}

func ResubmitRevision(ctx context.Context, notulis *models.User, risalah *models.RisalahRapat, judul string, tanggalRapat date.Date, newFilePath string) error {
	if risalah.Status != models.StatusRevisi || risalah.UserID != notulis.ID {
		return ErrInvalidTransition
	}

	oldPath := risalah.FilePath
	err := db.Transaction(ctx, func(ctx context.Context) error {
		now := date.Now(ctx)
		risalah.Judul = strings.TrimSpace(judul)
		risalah.TanggalRapat = tanggalRapat
		risalah.FilePath = newFilePath
		risalah.Status = models.StatusDraftDikirim
		risalah.UpdatedAt = now

		if err := model.Save(ctx, risalah); err != nil {
			return err
		}

		note := "Risalah telah diperbaiki dan dikirim ulang oleh Notulis."
		if err := appendTracking(ctx, risalah.ID, notulis.ID, models.StatusDraftDikirim, &note); err != nil {
			return err
		}

		pesan := fmt.Sprintf("Revisi draf risalah \"%s\" telah diunggah ulang dan menunggu verifikasi awal.", risalah.Judul)
		return NotifyRole(ctx, models.RoleKabagFasilitasi, risalah.ID, pesan)
	})
	if err != nil {
		return err
	}

	if oldPath != newFilePath {
		DeleteStoredPDF(ctx, oldPath)
	}
	return nil
}

func ApproveFasilitasi(ctx context.Context, kabag *models.User, risalah *models.RisalahRapat, catatan string) error {
	if risalah.Status != models.StatusDraftDikirim {
		return ErrInvalidTransition
	}

	return db.Transaction(ctx, func(ctx context.Context) error {
		risalah.Status = models.StatusReviewFasilitasi
		risalah.UpdatedAt = date.Now(ctx)
		if err := model.Save(ctx, risalah); err != nil {
			return err
		}

		noteStr := strings.TrimSpace(catatan)
		if noteStr == "" {
			noteStr = "Verifikasi awal disetujui oleh Kabag Fasilitasi dan diteruskan ke Kabag Persidangan."
		}
		if err := appendTracking(ctx, risalah.ID, kabag.ID, models.StatusReviewFasilitasi, &noteStr); err != nil {
			return err
		}

		pesan := fmt.Sprintf("Risalah \"%s\" telah lolos verifikasi awal dan menunggu verifikasi akhir Kabag Persidangan.", risalah.Judul)
		return NotifyRole(ctx, models.RoleKabagPersidangan, risalah.ID, pesan)
	})
}

func MarkReviewPersidangan(ctx context.Context, kabag *models.User, risalah *models.RisalahRapat, catatan string) error {
	if risalah.Status != models.StatusReviewFasilitasi {
		return ErrInvalidTransition
	}

	return db.Transaction(ctx, func(ctx context.Context) error {
		risalah.Status = models.StatusReviewPersidangan
		risalah.UpdatedAt = date.Now(ctx)
		if err := model.Save(ctx, risalah); err != nil {
			return err
		}

		noteStr := strings.TrimSpace(catatan)
		if noteStr == "" {
			noteStr = "Risalah sedang dalam proses verifikasi akhir oleh Kabag Persidangan."
		}
		return appendTracking(ctx, risalah.ID, kabag.ID, models.StatusReviewPersidangan, &noteStr)
	})
}

func ApprovePersidangan(ctx context.Context, kabag *models.User, risalah *models.RisalahRapat, catatan string) error {
	if risalah.Status != models.StatusReviewFasilitasi && risalah.Status != models.StatusReviewPersidangan {
		return ErrInvalidTransition
	}

	return db.Transaction(ctx, func(ctx context.Context) error {
		if risalah.Status == models.StatusReviewFasilitasi {
			autoNote := "Verifikasi akhir diperiksa oleh Kabag Persidangan."
			if err := appendTracking(ctx, risalah.ID, kabag.ID, models.StatusReviewPersidangan, &autoNote); err != nil {
				return err
			}
		}

		risalah.Status = models.StatusMenungguPersetujuanSekwan
		risalah.UpdatedAt = date.Now(ctx)
		if err := model.Save(ctx, risalah); err != nil {
			return err
		}

		noteStr := strings.TrimSpace(catatan)
		if noteStr == "" {
			noteStr = "Verifikasi akhir disetujui oleh Kabag Persidangan dan diteruskan ke Sekwan."
		}
		if err := appendTracking(ctx, risalah.ID, kabag.ID, models.StatusMenungguPersetujuanSekwan, &noteStr); err != nil {
			return err
		}

		pesan := fmt.Sprintf("Risalah \"%s\" menunggu persetujuan akhir dan rilis Sekwan.", risalah.Judul)
		return NotifyRole(ctx, models.RoleSekwan, risalah.ID, pesan)
	})
}

func ReturnForRevision(ctx context.Context, actor *models.User, risalah *models.RisalahRapat, catatan string) error {
	trimmed := strings.TrimSpace(catatan)
	if trimmed == "" {
		return ErrRevisionNoteNeeded
	}

	role := actor.RoleName(ctx)
	allowed := (role == models.RoleKabagFasilitasi && risalah.Status == models.StatusDraftDikirim) ||
		(role == models.RoleKabagPersidangan && (risalah.Status == models.StatusReviewFasilitasi || risalah.Status == models.StatusReviewPersidangan)) ||
		(role == models.RoleSekwan && risalah.Status == models.StatusMenungguPersetujuanSekwan)
	if !allowed {
		return ErrInvalidTransition
	}

	return db.Transaction(ctx, func(ctx context.Context) error {
		risalah.Status = models.StatusRevisi
		risalah.UpdatedAt = date.Now(ctx)
		if err := model.Save(ctx, risalah); err != nil {
			return err
		}

		if err := appendTracking(ctx, risalah.ID, actor.ID, models.StatusRevisi, &trimmed); err != nil {
			return err
		}

		pesan := fmt.Sprintf("Risalah \"%s\" dikembalikan untuk perbaikan oleh %s: %s", risalah.Judul, models.RoleLabel(role), trimmed)
		return NotifyUser(ctx, risalah.UserID, risalah.ID, pesan)
	})
}

func ApproveAndReleaseSekwan(ctx context.Context, sekwan *models.User, risalah *models.RisalahRapat, penerimaIDs []int64, catatan string, finalFilePath string) error {
	if risalah.Status != models.StatusMenungguPersetujuanSekwan {
		return ErrInvalidTransition
	}
	if len(penerimaIDs) == 0 {
		return ErrRecipientsNeeded
	}

	type idRow struct {
		ID int64 `json:"id"`
	}
	validPenerima, err := db.Select[idRow](
		ctx,
		"select u.id from users u join roles r on r.id = u.role_id where r.nama_role = ?",
		models.RolePenerima,
	)
	if err != nil {
		return err
	}
	validSet := make(map[int64]struct{}, len(validPenerima))
	for _, vp := range validPenerima {
		validSet[vp.ID] = struct{}{}
	}
	filteredIDs := make([]int64, 0, len(penerimaIDs))
	seen := make(map[int64]struct{}, len(penerimaIDs))
	for _, pid := range penerimaIDs {
		if _, ok := validSet[pid]; !ok {
			continue
		}
		if _, dup := seen[pid]; dup {
			continue
		}
		seen[pid] = struct{}{}
		filteredIDs = append(filteredIDs, pid)
	}
	if len(filteredIDs) == 0 {
		return ErrRecipientsNeeded
	}

	oldPath := risalah.FilePath
	err = db.Transaction(ctx, func(ctx context.Context) error {
		if finalFilePath != "" {
			risalah.FilePath = finalFilePath
		}
		risalah.Status = models.StatusTerkirim
		risalah.UpdatedAt = date.Now(ctx)
		if err := model.Save(ctx, risalah); err != nil {
			return err
		}

		rows := make([]db.Values, 0, len(filteredIDs))
		for _, pid := range filteredIDs {
			rows = append(rows, db.Values{
				"risalah_id":  risalah.ID,
				"penerima_id": pid,
				"is_dibaca":   false,
			})
		}
		if _, err := db.Table("distribusi_risalah").InsertOrIgnore(ctx, rows...); err != nil {
			return err
		}

		noteStr := strings.TrimSpace(catatan)
		if noteStr == "" {
			noteStr = fmt.Sprintf("Risalah disetujui dan dirilis oleh Sekwan kepada %d penerima.", len(filteredIDs))
		}
		if err := appendTracking(ctx, risalah.ID, sekwan.ID, models.StatusTerkirim, &noteStr); err != nil {
			return err
		}

		pesan := fmt.Sprintf("Risalah rapat final masuk: \"%s\" telah tersedia untuk diunduh dan dibaca.", risalah.Judul)
		if err := NotifyUsers(ctx, filteredIDs, risalah.ID, pesan); err != nil {
			return err
		}

		noteNotulis := fmt.Sprintf("Risalah \"%s\" telah disetujui Sekwan dan didistribusikan kepada %d penerima.", risalah.Judul, len(filteredIDs))
		return NotifyUser(ctx, risalah.UserID, risalah.ID, noteNotulis)
	})
	if err != nil {
		return err
	}

	if finalFilePath != "" && oldPath != finalFilePath {
		DeleteStoredPDF(ctx, oldPath)
	}
	return nil
}

func RecordRecipientRead(ctx context.Context, penerima *models.User, risalah *models.RisalahRapat) error {
	if penerima == nil || !penerima.HasRole(ctx, models.RolePenerima) {
		return nil
	}

	return db.Transaction(ctx, func(ctx context.Context) error {
		dist, err := db.SelectOne[models.DistribusiRisalah](
			ctx,
			"select id, risalah_id, penerima_id, is_dibaca, tgl_dibaca from distribusi_risalah where risalah_id = ? and penerima_id = ?",
			risalah.ID,
			penerima.ID,
		)
		if db.IsNotFound(err) {
			return nil
		}
		if err != nil {
			return err
		}
		if dist.IsDibaca {
			return nil
		}

		now := date.Now(ctx)
		if _, err := db.Exec(
			ctx,
			"update distribusi_risalah set is_dibaca = true, tgl_dibaca = ? where id = ? and is_dibaca = false",
			now,
			dist.ID,
		); err != nil {
			return err
		}

		if risalah.Status == models.StatusTerkirim {
			risalah.Status = models.StatusDibaca
			risalah.UpdatedAt = now
			if err := model.Save(ctx, risalah); err != nil {
				return err
			}
		}

		note := fmt.Sprintf("Risalah dibaca/diunduh oleh %s.", penerima.NamaLengkap)
		return appendTracking(ctx, risalah.ID, penerima.ID, models.StatusDibaca, &note)
	})
}
