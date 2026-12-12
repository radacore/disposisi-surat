package risalahverifications

import (
	"errors"
	"net/http"

	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

type VerificationForm struct {
	Decision string `json:"decision"`
	Catatan  string `json:"catatan"`
}

func (f *VerificationForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Decision, rule.Required, rule.In("approve", "return", "start_review")),
		rule.Field(&f.Catatan, rule.Max(2000)),
	)
}

func Store(r *web.Request) *web.Response {
	item, err := model.FromRoute[models.RisalahRapat](r, "risalah")
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	role := user.RoleName(r)

	switch role {
	case models.RoleKabagFasilitasi:
		if err := auth.Authorize(r, models.VerifyFasilitasi(&item)); err != nil {
			return web.Fail(err)
		}
	case models.RoleKabagPersidangan:
		if err := auth.Authorize(r, models.VerifyPersidangan(&item)); err != nil {
			return web.Fail(err)
		}
	default:
		return web.Abort(http.StatusForbidden)
	}

	form, err := r.Validate[VerificationForm]()
	if err != nil {
		return web.Fail(err)
	}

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

	if role == models.RoleKabagFasilitasi {
		if err := actions.ApproveFasilitasi(r, user, &item, form.Catatan); err != nil {
			return web.Fail(err)
		}
		inertia.Flash(r, "success", "Verifikasi awal disetujui dan diteruskan ke Kabag Persidangan.")
		return web.RedirectRoute("risalah.show", "risalah", item.ID)
	}

	if form.Decision == "start_review" {
		if err := actions.MarkReviewPersidangan(r, user, &item, form.Catatan); err != nil {
			return web.Fail(err)
		}
		inertia.Flash(r, "success", "Status risalah diperbarui menjadi Review Persidangan.")
		return web.RedirectRoute("risalah.show", "risalah", item.ID)
	}

	if err := actions.ApprovePersidangan(r, user, &item, form.Catatan); err != nil {
		return web.Fail(err)
	}
	inertia.Flash(r, "success", "Verifikasi akhir disetujui dan diteruskan ke Sekretaris Dewan.")
	return web.RedirectRoute("risalah.show", "risalah", item.ID)
}
