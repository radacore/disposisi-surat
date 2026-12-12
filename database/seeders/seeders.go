package seeders

import (
	"context"

	laravel "go.laravel.com"
	"go.laravel.com/db"
	"go.laravel.com/hash"
	"go.laravel.com/model"

	"app/models"
)

var All = []laravel.Seeder{
	{Name: "roles", Run: seedRoles},
	{Name: "users", Run: seedUsers},
}

func seedRoles(ctx context.Context) error {
	rows := make([]db.Values, 0, len(models.AllRoles))
	for _, r := range models.AllRoles {
		rows = append(rows, db.Values{"nama_role": r})
	}
	_, err := db.Table("roles").InsertOrIgnore(ctx, rows...)
	return err
}

func seedUsers(ctx context.Context) error {
	if err := seedRoles(ctx); err != nil {
		return err
	}

	roles, err := model.Query[models.Role]().Get(ctx)
	if err != nil {
		return err
	}
	roleMap := make(map[string]int64, len(roles))
	for _, r := range roles {
		roleMap[r.NamaRole] = r.ID
	}

	hashed, err := hash.Make(ctx, "password123")
	if err != nil {
		return err
	}

	defaults := []struct {
		Username    string
		NamaLengkap string
		Email       string
		Role        string
	}{
		{"admin", "Administrator Sistem", "admin@dprd.sulselprov.go.id", models.RoleAdmin},
		{"notulis", "Andi Nurhayati, S.Sos", "notulis@dprd.sulselprov.go.id", models.RoleNotulis},
		{"kabag_fasilitasi", "Drs. H. Syamsul Alam, M.Si", "fasilitasi@dprd.sulselprov.go.id", models.RoleKabagFasilitasi},
		{"kabag_persidangan", "Muh. Ridwan, S.H., M.H", "persidangan@dprd.sulselprov.go.id", models.RoleKabagPersidangan},
		{"sekwan", "Dr. H. M. Jabir, S.H., M.Si", "sekwan@dprd.sulselprov.go.id", models.RoleSekwan},
		{"pimpinan_dprd", "H. Andi Rachmatika Dewi (Pimpinan DPRD)", "pimpinan@dprd.sulselprov.go.id", models.RolePenerima},
		{"anggota_dprd1", "Ir. H. Darmawangsyah Muin (Anggota DPRD)", "anggota1@dprd.sulselprov.go.id", models.RolePenerima},
		{"anggota_dprd2", "Hj. Andi Ina Kartika Sari (Anggota DPRD)", "anggota2@dprd.sulselprov.go.id", models.RolePenerima},
	}

	for _, u := range defaults {
		exists, err := db.Table("users").Where("username", "=", u.Username).Exists(ctx)
		if err != nil {
			return err
		}
		if exists {
			continue
		}
		email := u.Email
		rec := models.User{
			RoleID:      roleMap[u.Role],
			Username:    u.Username,
			Password:    hashed,
			NamaLengkap: u.NamaLengkap,
			Email:       &email,
		}
		if err := model.Create(ctx, &rec); err != nil {
			return err
		}
	}

	return nil
}
