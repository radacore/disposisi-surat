package migrations

import (
	"context"

	"go.laravel.com/schema"
	"go.laravel.com/session"
)

func createUsersTable(ctx context.Context) error {
	if err := schema.Create(ctx, "roles", func(table *schema.Blueprint) {
		table.ID()
		table.String("nama_role").Unique()
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "users", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("role_id").References("roles").RestrictOnDelete()
		table.String("username").Unique()
		table.String("password")
		table.String("nama_lengkap")
		table.String("email").Nullable()
		table.RememberToken()
		table.Timestamps()

		table.Index("role_id")
	}); err != nil {
		return err
	}

	return session.CreateTable(ctx)
}
