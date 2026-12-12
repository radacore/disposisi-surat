package risalahfiles

import (
	"fmt"
	"regexp"
	"strings"

	"go.laravel.com/auth"
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

var nonSafeName = regexp.MustCompile(`[^a-zA-Z0-9_-]+`)

func safeFilename(judul string, id int64) string {
	clean := nonSafeName.ReplaceAllString(strings.TrimSpace(judul), "_")
	clean = strings.Trim(clean, "_")
	if len(clean) > 60 {
		clean = clean[:60]
	}
	if clean == "" {
		clean = fmt.Sprintf("risalah_%d", id)
	}
	return clean + ".pdf"
}

func Show(r *web.Request) *web.Response {
	item, err := model.FromRoute[models.RisalahRapat](r, "risalah")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, models.ViewRisalah(&item)); err != nil {
		return web.Fail(err)
	}

	if !r.IsPrefetch() {
		_ = actions.RecordRecipientRead(r, models.CurrentUser(r), &item)
	}

	return web.DiskFile(storage.From(r), item.FilePath).
		WithHeader("Content-Type", "application/pdf")
}

func Download(r *web.Request) *web.Response {
	item, err := model.FromRoute[models.RisalahRapat](r, "risalah")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, models.ViewRisalah(&item)); err != nil {
		return web.Fail(err)
	}

	if !r.IsPrefetch() {
		_ = actions.RecordRecipientRead(r, models.CurrentUser(r), &item)
	}

	return web.DiskDownload(storage.From(r), item.FilePath, safeFilename(item.Judul, item.ID))
}
