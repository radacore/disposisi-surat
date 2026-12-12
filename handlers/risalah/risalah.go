package risalah

import (
	"errors"
	"strings"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

type ListFilters struct {
	Q      string `query:"q"`
	Status string `query:"status"`
	Dari   string `query:"dari"`
	Sampai string `query:"sampai"`
}

type RisalahListRow struct {
	ID            int64     `json:"id"`
	Judul         string    `json:"judul"`
	TanggalRapat  date.Date `json:"tanggal_rapat"`
	Status        string    `json:"status"`
	TglUpload     time.Time `json:"tgl_upload"`
	UpdatedAt     time.Time `json:"updated_at"`
	UploaderNama  string    `json:"uploader_nama"`
	TotalPenerima int64     `json:"total_penerima"`
	SudahDibaca   int64     `json:"sudah_dibaca"`
	IsDibacaSaya  *bool     `json:"is_dibaca_saya"`
}

type TrackingRow struct {
	ID        int64     `json:"id"`
	Status    string    `json:"status"`
	Catatan   *string   `json:"catatan"`
	TglUpdate time.Time `json:"tgl_update"`
	ActorNama string    `json:"actor_nama"`
	ActorRole string    `json:"actor_role"`
}

type DistribusiRow struct {
	ID           int64      `json:"id"`
	PenerimaID   int64      `json:"penerima_id"`
	PenerimaNama string     `json:"penerima_nama"`
	Username     string     `json:"username"`
	IsDibaca     bool       `json:"is_dibaca"`
	TglDibaca    *time.Time `json:"tgl_dibaca"`
}

type RecipientOption struct {
	ID          int64   `json:"id"`
	NamaLengkap string  `json:"nama_lengkap"`
	Username    string  `json:"username"`
	Email       *string `json:"email"`
}

type StoreRisalah struct {
	Judul        string      `json:"judul"`
	TanggalRapat string      `json:"tanggal_rapat"`
	File         *web.Upload `json:"file"`
}

func (f *StoreRisalah) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Judul, rule.Required, rule.Max(255)),
		rule.Field(&f.TanggalRapat, rule.Required),
	)
}

func Index(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	role := user.RoleName(r)
	filters, _ := r.Query[ListFilters]()

	q := strings.TrimSpace(filters.Q)
	status := strings.TrimSpace(filters.Status)
	dari := strings.TrimSpace(filters.Dari)
	sampai := strings.TrimSpace(filters.Sampai)

	var sql string
	var args []any

	if role == models.RolePenerima {
		sql = `
			select r.id, r.judul, r.tanggal_rapat, r.status, r.tgl_upload, r.updated_at,
			       u.nama_lengkap as uploader_nama,
			       (select count(*) from distribusi_risalah d2 where d2.risalah_id = r.id) as total_penerima,
			       (select count(*) from distribusi_risalah d3 where d3.risalah_id = r.id and d3.is_dibaca = true) as sudah_dibaca,
			       d.is_dibaca as is_dibaca_saya
			from distribusi_risalah d
			join risalah_rapat r on r.id = d.risalah_id
			join users u on u.id = r.user_id
			where d.penerima_id = ? and r.status in (?, ?)
		`
		args = append(args, user.ID, models.StatusTerkirim, models.StatusDibaca)
	} else {
		sql = `
			select r.id, r.judul, r.tanggal_rapat, r.status, r.tgl_upload, r.updated_at,
			       u.nama_lengkap as uploader_nama,
			       (select count(*) from distribusi_risalah d2 where d2.risalah_id = r.id) as total_penerima,
			       (select count(*) from distribusi_risalah d3 where d3.risalah_id = r.id and d3.is_dibaca = true) as sudah_dibaca,
			       null::boolean as is_dibaca_saya
			from risalah_rapat r
			join users u on u.id = r.user_id
			where 1=1
		`
	}

	if q != "" {
		like := "%" + strings.ToLower(q) + "%"
		sql += " and (lower(r.judul) like ? or lower(u.nama_lengkap) like ?)"
		args = append(args, like, like)
	}
	if status != "" {
		sql += " and r.status = ?"
		args = append(args, status)
	}
	if dari != "" {
		if d, err := date.Parse(dari); err == nil {
			sql += " and r.tanggal_rapat >= ?"
			args = append(args, d)
		}
	}
	if sampai != "" {
		if d, err := date.Parse(sampai); err == nil {
			sql += " and r.tanggal_rapat <= ?"
			args = append(args, d)
		}
	}

	sql += " order by r.updated_at desc, r.id desc"

	rows, err := db.Select[RisalahListRow](r, sql, args...)
	if err != nil {
		return web.Fail(err)
	}
	if rows == nil {
		rows = []RisalahListRow{}
	}

	return inertia.Render("Risalah/Index", inertia.Props{
		"risalah":  rows,
		"filters":  filters,
		"statuses": models.AllStatuses,
	})
}

func Create(r *web.Request) *web.Response {
	if err := auth.Authorize(r, models.UploadRisalah()); err != nil {
		return web.Fail(err)
	}
	return inertia.Render("Risalah/Create")
}

func Store(r *web.Request) *web.Response {
	if err := auth.Authorize(r, models.UploadRisalah()); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[StoreRisalah]()
	if err != nil {
		return web.Fail(err)
	}

	tglRapat, err := date.Parse(form.TanggalRapat)
	if err != nil {
		return web.Invalid("tanggal_rapat", "Format tanggal rapat tidak valid (YYYY-MM-DD).")
	}

	filePath, err := actions.ValidateAndStorePDF(r, form.File)
	if err != nil {
		if errors.Is(err, actions.ErrPDFRequired) || errors.Is(err, actions.ErrPDFInvalid) || errors.Is(err, actions.ErrPDFTooLarge) {
			return web.Invalid("file", err.Error())
		}
		return web.Fail(err)
	}

	created, err := actions.SubmitDraft(r, models.CurrentUser(r), form.Judul, tglRapat, filePath)
	if err != nil {
		actions.DeleteStoredPDF(r, filePath)
		return web.Fail(err)
	}

	inertia.Flash(r, "success", "Draf risalah rapat berhasil diunggah dan dikirim ke Kabag Fasilitasi.")
	return web.RedirectRoute("risalah.show", "risalah", created.ID)
}

func Show(r *web.Request) *web.Response {
	item, err := model.FromRoute[models.RisalahRapat](r, "risalah")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, models.ViewRisalah(&item)); err != nil {
		return web.Fail(err)
	}

	uploader, _ := model.Find[models.User](r, item.UserID)

	trackings, err := db.Select[TrackingRow](r, `
		select t.id, t.status, t.catatan, t.tgl_update, u.nama_lengkap as actor_nama, rl.nama_role as actor_role
		from tracking t
		join users u on u.id = t.user_id
		join roles rl on rl.id = u.role_id
		where t.risalah_id = ?
		order by t.tgl_update asc, t.id asc
	`, item.ID)
	if err != nil {
		return web.Fail(err)
	}
	for i := range trackings {
		trackings[i].ActorRole = models.RoleLabel(trackings[i].ActorRole)
	}
	if trackings == nil {
		trackings = []TrackingRow{}
	}

	distribusi, err := db.Select[DistribusiRow](r, `
		select d.id, d.penerima_id, u.nama_lengkap as penerima_nama, u.username, d.is_dibaca, d.tgl_dibaca
		from distribusi_risalah d
		join users u on u.id = d.penerima_id
		where d.risalah_id = ?
		order by u.nama_lengkap asc
	`, item.ID)
	if err != nil {
		return web.Fail(err)
	}
	if distribusi == nil {
		distribusi = []DistribusiRow{}
	}

	user := models.CurrentUser(r)
	role := user.RoleName(r)

	var recipients []RecipientOption
	if role == models.RoleSekwan && item.Status == models.StatusMenungguPersetujuanSekwan {
		recipients, _ = db.Select[RecipientOption](r, `
			select u.id, u.nama_lengkap, u.username, u.email
			from users u
			join roles rl on rl.id = u.role_id
			where rl.nama_role = ?
			order by u.nama_lengkap asc
		`, models.RolePenerima)
	}
	if recipients == nil {
		recipients = []RecipientOption{}
	}

	var latestRevisionNote *string
	for i := len(trackings) - 1; i >= 0; i-- {
		if trackings[i].Status == models.StatusRevisi && trackings[i].Catatan != nil {
			latestRevisionNote = trackings[i].Catatan
			break
		}
	}

	canRevise := auth.Authorize(r, models.ReviseRisalah(&item)) == nil
	canVerifyFasilitasi := auth.Authorize(r, models.VerifyFasilitasi(&item)) == nil
	canVerifyPersidangan := auth.Authorize(r, models.VerifyPersidangan(&item)) == nil
	canApproveSekwan := auth.Authorize(r, models.ApproveSekwan(&item)) == nil

	return inertia.Render("Risalah/Show", inertia.Props{
		"risalah": map[string]any{
			"id":            item.ID,
			"user_id":       item.UserID,
			"judul":         item.Judul,
			"tanggal_rapat": item.TanggalRapat,
			"status":        item.Status,
			"tgl_upload":    item.TglUpload,
			"updated_at":    item.UpdatedAt,
			"uploader_nama": uploader.NamaLengkap,
		},
		"trackings":          trackings,
		"distribusi":         distribusi,
		"recipients":         recipients,
		"latestRevisionNote": latestRevisionNote,
		"abilities": map[string]bool{
			"can_revise":             canRevise,
			"can_verify_fasilitasi":  canVerifyFasilitasi,
			"can_verify_persidangan": canVerifyPersidangan,
			"can_approve_sekwan":     canApproveSekwan,
		},
	})
}
