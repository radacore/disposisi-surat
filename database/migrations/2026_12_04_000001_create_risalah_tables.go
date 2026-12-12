package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createRisalahTables(ctx context.Context) error {
	if err := schema.Create(ctx, "risalah_rapat", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("user_id").References("users").RestrictOnDelete()
		table.String("judul")
		table.Date("tanggal_rapat")
		table.String("file_path")
		table.String("status").Default("Draft Dikirim")
		table.Timestamp("tgl_upload").UseCurrent()
		table.Timestamp("updated_at").UseCurrent()

		table.Check(
			"risalah_rapat_status_check",
			"status IN ('Draft Dikirim', 'Review Fasilitasi', 'Review Persidangan', 'Revisi', 'Menunggu Persetujuan Sekwan', 'Terkirim', 'Dibaca')",
		)
		table.Index("status", "tgl_upload")
		table.Index("user_id")
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "tracking", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("risalah_id").References("risalah_rapat").CascadeOnDelete()
		table.ForeignID("user_id").References("users").RestrictOnDelete()
		table.String("status")
		table.Text("catatan").Nullable()
		table.Timestamp("tgl_update").UseCurrent()

		table.Index("risalah_id", "tgl_update")
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "distribusi_risalah", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("risalah_id").References("risalah_rapat").CascadeOnDelete()
		table.ForeignID("penerima_id").References("users").CascadeOnDelete()
		table.Boolean("is_dibaca").Default(false)
		table.Timestamp("tgl_dibaca").Nullable()

		table.Unique("risalah_id", "penerima_id")
		table.Index("penerima_id", "is_dibaca")
	}); err != nil {
		return err
	}

	return schema.Create(ctx, "notifikasi", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("user_id").References("users").CascadeOnDelete()
		table.ForeignID("risalah_id").References("risalah_rapat").CascadeOnDelete()
		table.Text("pesan")
		table.Boolean("is_dibaca").Default(false)
		table.Timestamp("tgl_kirim").UseCurrent()

		table.Index("user_id", "is_dibaca", "tgl_kirim")
	})
}
