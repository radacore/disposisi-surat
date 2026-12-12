package models

import (
	"context"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/model"
)

type User struct {
	ID            int64     `json:"id"`
	RoleID        int64     `json:"role_id"`
	Username      string    `json:"username"`
	Password      string    `json:"-"`
	NamaLengkap   string    `json:"nama_lengkap"`
	Email         *string   `json:"email"`
	RememberToken *string   `json:"-"`
	CreatedAt     time.Time `json:"created_at"`
	UpdatedAt     time.Time `json:"updated_at"`

	Role *Role `json:"role,omitzero" model:"belongs_to"`
}

func (u *User) RoleName(ctx context.Context) string {
	if u == nil {
		return ""
	}
	if u.Role != nil {
		return u.Role.NamaRole
	}
	role, err := model.Find[Role](ctx, u.RoleID)
	if err != nil {
		return ""
	}
	u.Role = &role
	return role.NamaRole
}

func (u *User) HasRole(ctx context.Context, roles ...string) bool {
	current := u.RoleName(ctx)
	for _, r := range roles {
		if current == r {
			return true
		}
	}
	return false
}

func CurrentUser(ctx context.Context) *User {
	return auth.User[User](ctx)
}

func ManageUsers() auth.Ability[User] {
	return func(ctx context.Context, user *User) error {
		return auth.Allow(user != nil && user.HasRole(ctx, RoleAdmin))
	}
}
