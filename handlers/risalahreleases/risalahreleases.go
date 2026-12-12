package risalahreleases

import (
	"errors"
	"strconv"
	"strings"

	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

type ReleaseForm struct {
	Decision    string      `json:"decision"`
	Catatan     string      `json:"catatan"`
	PenerimaIDs string      `json:"penerima_ids"`
	File        *web.Upload `json:"file"`
}

func (f *ReleaseForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Decision, rule.Required, rule.In("approve", "return")),
		rule.Field(&f.Catatan, rule.Max(2000)),
	)
}

func parseIDList(raw string) []int64 {
	parts := strings.Split(raw, ",")
	ids := make([]int64, 0, len(parts))
	for _, p := range parts {
		trimmed := strings.TrimSpace(p)
		if trimmed == "" {
			continue
		}
		if id, err := strconv.ParseInt(trimmed, 10, 64); err == nil && id > 0 {
			ids = append(ids, id)
		}
	}
	return ids
}

func Store(r *web.Request) *web.Response {
	item, err := model.FromRoute[models.RisalahRapat](r, "risalah")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, models.ApproveSekwan(&item)); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[ReleaseForm]()
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)

	if form.Decision == "return" {
		if err := actions.ReturnForRevision(r, user, &item, form.Catatan); err != nil {
			if errors.Is(err, actions.ErrRevisionNoteNeeded) {
				return web.Invalid("catatan", err.Error())
			}
			return web.Fail(err)
		}
		inertia.Flash(r, "success", "Risalah dikembalikan ke Notulis dengan status Revisi.")
		return web.RedirectRoute("risalah.show", "risalah", item.ID)
	}

	penerimaIDs := parseIDList(form.PenerimaIDs)
	if len(penerimaIDs) == 0 {
		return web.Invalid("penerima_ids", actions.ErrRecipientsNeeded.Error())
	}

	var finalPath string
	if form.File != nil {
		finalPath, err = actions.ValidateAndStorePDF(r, form.File)
		if err != nil {
			if errors.Is(err, actions.ErrPDFInvalid) || errors.Is(err, actions.ErrPDFTooLarge) {
				return web.Invalid("file", err.Error())
			}
			return web.Fail(err)
		}
	}

	if err := actions.ApproveAndReleaseSekwan(r, user, &item, penerimaIDs, form.Catatan, finalPath); err != nil {
		if finalPath != "" {
			actions.DeleteStoredPDF(r, finalPath)
		}
		if errors.Is(err, actions.ErrRecipientsNeeded) {
			return web.Invalid("penerima_ids", err.Error())
		}
		return web.Fail(err)
	}

	inertia.Flash(r, "success", "Risalah rapat final disetujui dan didistribusikan ke penerima.")
	return web.RedirectRoute("risalah.show", "risalah", item.ID)
}
