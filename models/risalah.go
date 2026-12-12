package models

import (
	"context"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/date"
	"go.laravel.com/db"
)

const (
	StatusDraftDikirim              = "Draft Dikirim"
	StatusReviewFasilitasi          = "Review Fasilitasi"
	StatusReviewPersidangan         = "Review Persidangan"
	StatusRevisi                    = "Revisi"
	StatusMenungguPersetujuanSekwan = "Menunggu Persetujuan Sekwan"
	StatusTerkirim                  = "Terkirim"
	StatusDibaca                    = "Dibaca"
)

var AllStatuses = []string{
	StatusDraftDikirim,
	StatusReviewFasilitasi,
	StatusReviewPersidangan,
	StatusRevisi,
	StatusMenungguPersetujuanSekwan,
	StatusTerkirim,
	StatusDibaca,
}

type RisalahRapat struct {
	ID           int64     `json:"id"`
	UserID       int64     `json:"user_id"`
	Judul        string    `json:"judul"`
	TanggalRapat date.Date `json:"tanggal_rapat"`
	FilePath     string    `json:"file_path"`
	Status       string    `json:"status" db:",default"`
	TglUpload    time.Time `json:"tgl_upload" db:",default"`
	UpdatedAt    time.Time `json:"updated_at" db:",default"`

	User *User `json:"user,omitzero" model:"belongs_to"`
}

func (RisalahRapat) TableName() string {
	return "risalah_rapat"
}

type Tracking struct {
	ID        int64     `json:"id"`
	RisalahID int64     `json:"risalah_id"`
	UserID    int64     `json:"user_id"`
	Status    string    `json:"status"`
	Catatan   *string   `json:"catatan"`
	TglUpdate time.Time `json:"tgl_update" db:",default"`

	User *User `json:"user,omitzero" model:"belongs_to"`
}

func (Tracking) TableName() string {
	return "tracking"
}

type DistribusiRisalah struct {
	ID         int64      `json:"id"`
	RisalahID  int64      `json:"risalah_id"`
	PenerimaID int64      `json:"penerima_id"`
	IsDibaca   bool       `json:"is_dibaca" db:",default"`
	TglDibaca  *time.Time `json:"tgl_dibaca"`
}

func (DistribusiRisalah) TableName() string {
	return "distribusi_risalah"
}

type Notifikasi struct {
	ID        int64     `json:"id"`
	UserID    int64     `json:"user_id"`
	RisalahID int64     `json:"risalah_id"`
	Pesan     string    `json:"pesan"`
	IsDibaca  bool      `json:"is_dibaca" db:",default"`
	TglKirim  time.Time `json:"tgl_kirim" db:",default"`
}

func (Notifikasi) TableName() string {
	return "notifikasi"
}

func UploadRisalah() auth.Ability[User] {
	return func(ctx context.Context, user *User) error {
		return auth.Allow(user != nil && user.HasRole(ctx, RoleNotulis))
	}
}

func ReviseRisalah(risalah *RisalahRapat) auth.Ability[User] {
	return func(ctx context.Context, user *User) error {
		return auth.Allow(
			user != nil &&
				user.HasRole(ctx, RoleNotulis) &&
				risalah.UserID == user.ID &&
				risalah.Status == StatusRevisi,
		)
	}
}

func VerifyFasilitasi(risalah *RisalahRapat) auth.Ability[User] {
	return func(ctx context.Context, user *User) error {
		return auth.Allow(
			user != nil &&
				user.HasRole(ctx, RoleKabagFasilitasi) &&
				risalah.Status == StatusDraftDikirim,
		)
	}
}

func VerifyPersidangan(risalah *RisalahRapat) auth.Ability[User] {
	return func(ctx context.Context, user *User) error {
		return auth.Allow(
			user != nil &&
				user.HasRole(ctx, RoleKabagPersidangan) &&
				(risalah.Status == StatusReviewFasilitasi || risalah.Status == StatusReviewPersidangan),
		)
	}
}

func ApproveSekwan(risalah *RisalahRapat) auth.Ability[User] {
	return func(ctx context.Context, user *User) error {
		return auth.Allow(
			user != nil &&
				user.HasRole(ctx, RoleSekwan) &&
				risalah.Status == StatusMenungguPersetujuanSekwan,
		)
	}
}

func ViewRisalah(risalah *RisalahRapat) auth.Ability[User] {
	return func(ctx context.Context, user *User) error {
		if user == nil {
			return auth.Deny("Autentikasi diperlukan.")
		}
		if user.HasRole(ctx, RoleAdmin, RoleNotulis, RoleKabagFasilitasi, RoleKabagPersidangan, RoleSekwan) {
			return auth.Allow(true)
		}
		if user.HasRole(ctx, RolePenerima) {
			if risalah.Status != StatusTerkirim && risalah.Status != StatusDibaca {
				return auth.Deny("Risalah belum tersedia untuk penerima.")
			}
			exists, err := db.Table("distribusi_risalah").
				Where("risalah_id", "=", risalah.ID).
				Where("penerima_id", "=", user.ID).
				Exists(ctx)
			if err != nil {
				return err
			}
			return auth.Allow(exists)
		}
		return auth.Allow(false)
	}
}
