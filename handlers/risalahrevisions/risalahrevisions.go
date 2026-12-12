package risalahrevisions

import (
	"errors"

	"go.laravel.com/auth"
	"go.laravel.com/date"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

type ReviseForm struct {
	Judul        string      `json:"judul"`
	TanggalRapat string      `json:"tanggal_rapat"`
	File         *web.Upload `json:"file"`
}

func (f *ReviseForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Judul, rule.Required, rule.Max(255)),
		rule.Field(&f.TanggalRapat, rule.Required),
	)
}

func Store(r *web.Request) *web.Response {
	item, err := model.FromRoute[models.RisalahRapat](r, "risalah")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, models.ReviseRisalah(&item)); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[ReviseForm]()
	if err != nil {
		return web.Fail(err)
	}

	tglRapat, err := date.Parse(form.TanggalRapat)
	if err != nil {
		return web.Invalid("tanggal_rapat", "Format tanggal rapat tidak valid (YYYY-MM-DD).")
	}

	newPath, err := actions.ValidateAndStorePDF(r, form.File)
	if err != nil {
		if errors.Is(err, actions.ErrPDFRequired) || errors.Is(err, actions.ErrPDFInvalid) || errors.Is(err, actions.ErrPDFTooLarge) {
			return web.Invalid("file", err.Error())
		}
		return web.Fail(err)
	}

	if err := actions.ResubmitRevision(r, models.CurrentUser(r), &item, form.Judul, tglRapat, newPath); err != nil {
		actions.DeleteStoredPDF(r, newPath)
		return web.Fail(err)
	}

	inertia.Flash(r, "success", "Revisi risalah berhasil diunggah ulang dan dikirim kembali untuk verifikasi.")
	return web.RedirectRoute("risalah.show", "risalah", item.ID)
}
