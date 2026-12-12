package feature_test

import (
	"fmt"
	"net/url"
	"testing"

	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/webtest"

	"app/models"
	"app/tests"
)

var minimalValidPDF = []byte("%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n")

func TestFullRisalahWorkflowEndToEnd(t *testing.T) {
	client := tests.New(t)

	notulis := makeUserWithRole(t, client, models.RoleNotulis, "notulis_wf", "Notulis Rapat")
	kFas := makeUserWithRole(t, client, models.RoleKabagFasilitasi, "kfas_wf", "Kabag Fasilitasi")
	kPers := makeUserWithRole(t, client, models.RoleKabagPersidangan, "kpers_wf", "Kabag Persidangan")
	sekwan := makeUserWithRole(t, client, models.RoleSekwan, "sekwan_wf", "Sekretaris Dewan")
	penerima1 := makeUserWithRole(t, client, models.RolePenerima, "penerima1_wf", "Pimpinan DPRD")
	penerima2 := makeUserWithRole(t, client, models.RolePenerima, "penerima2_wf", "Anggota DPRD")

	// 1. Notulis uploads valid PDF -> Draft Dikirim + notify Kabag Fasilitasi
	client.ActingAs(&notulis).Upload("/risalah", url.Values{
		"judul":         {"Risalah Rapat Paripurna APBD 2026"},
		"tanggal_rapat": {"2026-12-04"},
	}, webtest.File{
		Field:   "file",
		Name:    "paripurna.pdf",
		Content: minimalValidPDF,
	}).AssertOK().AssertInertia("Risalah/Show")

	item, err := model.Query[models.RisalahRapat]().
		WhereEq("judul", "Risalah Rapat Paripurna APBD 2026").
		First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	if item.Status != models.StatusDraftDikirim {
		t.Fatalf("expected %s, got %s", models.StatusDraftDikirim, item.Status)
	}
	client.AssertDatabaseHas("notifikasi", db.Values{
		"user_id":    kFas.ID,
		"risalah_id": item.ID,
		"is_dibaca":  false,
	})

	// Penerima cannot view or download unapproved draft
	client.ActingAs(&penerima1).Get(fmt.Sprintf("/risalah/%d", item.ID)).AssertForbidden()
	client.ActingAs(&penerima1).Get(fmt.Sprintf("/risalah/%d/download", item.ID)).AssertForbidden()

	// 2. Kabag Fasilitasi approves -> Review Fasilitasi + notify Kabag Persidangan
	client.ActingAs(&kFas).Post(fmt.Sprintf("/risalah/%d/verifikasi", item.ID), url.Values{
		"decision": {"approve"},
		"catatan":  {"Format dan isi awal sudah sesuai."},
	}).AssertRedirect(fmt.Sprintf("/risalah/%d", item.ID))

	client.AssertDatabaseHas("risalah_rapat", db.Values{
		"id":     item.ID,
		"status": models.StatusReviewFasilitasi,
	})
	client.AssertDatabaseHas("notifikasi", db.Values{
		"user_id":    kPers.ID,
		"risalah_id": item.ID,
	})

	// 3. Kabag Persidangan marks Review Persidangan then approves -> Menunggu Persetujuan Sekwan
	client.ActingAs(&kPers).Post(fmt.Sprintf("/risalah/%d/verifikasi", item.ID), url.Values{
		"decision": {"start_review"},
	}).AssertRedirect(fmt.Sprintf("/risalah/%d", item.ID))

	client.AssertDatabaseHas("risalah_rapat", db.Values{
		"id":     item.ID,
		"status": models.StatusReviewPersidangan,
	})

	client.ActingAs(&kPers).Post(fmt.Sprintf("/risalah/%d/verifikasi", item.ID), url.Values{
		"decision": {"approve"},
		"catatan":  {"Verifikasi akhir selesai."},
	}).AssertRedirect(fmt.Sprintf("/risalah/%d", item.ID))

	client.AssertDatabaseHas("risalah_rapat", db.Values{
		"id":     item.ID,
		"status": models.StatusMenungguPersetujuanSekwan,
	})
	client.AssertDatabaseHas("notifikasi", db.Values{
		"user_id":    sekwan.ID,
		"risalah_id": item.ID,
	})

	// 4. Sekwan approves & releases to penerima1 and penerima2 -> Terkirim
	client.ActingAs(&sekwan).Post(fmt.Sprintf("/risalah/%d/rilis", item.ID), url.Values{
		"decision":     {"approve"},
		"penerima_ids": {fmt.Sprintf("%d,%d", penerima1.ID, penerima2.ID)},
		"catatan":      {"Disetujui untuk didistribusikan."},
	}).AssertRedirect(fmt.Sprintf("/risalah/%d", item.ID))

	client.AssertDatabaseHas("risalah_rapat", db.Values{
		"id":     item.ID,
		"status": models.StatusTerkirim,
	})
	client.AssertDatabaseHas("distribusi_risalah", db.Values{
		"risalah_id":  item.ID,
		"penerima_id": penerima1.ID,
		"is_dibaca":   false,
	})
	client.AssertDatabaseHas("notifikasi", db.Values{
		"user_id":    penerima1.ID,
		"risalah_id": item.ID,
	})

	// 5. Penerima1 downloads PDF -> auto-marks is_dibaca=true & status becomes Dibaca (idempotent)
	client.ActingAs(&penerima1).Get(fmt.Sprintf("/risalah/%d/download", item.ID)).AssertOK()

	client.AssertDatabaseHas("distribusi_risalah", db.Values{
		"risalah_id":  item.ID,
		"penerima_id": penerima1.ID,
		"is_dibaca":   true,
	})
	client.AssertDatabaseHas("distribusi_risalah", db.Values{
		"risalah_id":  item.ID,
		"penerima_id": penerima2.ID,
		"is_dibaca":   false,
	})
	client.AssertDatabaseHas("risalah_rapat", db.Values{
		"id":     item.ID,
		"status": models.StatusDibaca,
	})

	// Verify notification read authorization
	notifP1, err := model.Query[models.Notifikasi]().
		WhereEq("user_id", penerima1.ID).
		WhereEq("risalah_id", item.ID).
		First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	// penerima2 cannot mark penerima1's notification as read
	client.ActingAs(&penerima2).Post(fmt.Sprintf("/notifikasi/%d/baca", notifP1.ID), nil).AssertForbidden()
	// penerima1 can mark own notification read and is redirected to risalah detail
	client.ActingAs(&penerima1).Post(fmt.Sprintf("/notifikasi/%d/baca", notifP1.ID), nil).
		AssertRedirect(fmt.Sprintf("/risalah/%d", item.ID))
	client.AssertDatabaseHas("notifikasi", db.Values{
		"id":        notifP1.ID,
		"is_dibaca": true,
	})
}

func TestRevisionLoopAndInvalidPDFRejection(t *testing.T) {
	client := tests.New(t)
	notulis := makeUserWithRole(t, client, models.RoleNotulis, "notulis_rev", "Notulis Revisi")
	kFas := makeUserWithRole(t, client, models.RoleKabagFasilitasi, "kfas_rev", "Kabag Fasilitasi Revisi")

	// Spoofed non-PDF file must be rejected
	client.ActingAs(&notulis).Upload("/risalah", url.Values{
		"judul":         {"Risalah File Palsu"},
		"tanggal_rapat": {"2026-12-04"},
	}, webtest.File{
		Field:   "file",
		Name:    "palsu.pdf",
		Content: []byte("bukan file pdf asli"),
	}).AssertInvalid("file")

	// Valid PDF upload
	client.ActingAs(&notulis).Upload("/risalah", url.Values{
		"judul":         {"Risalah Komisi A"},
		"tanggal_rapat": {"2026-12-04"},
	}, webtest.File{
		Field:   "file",
		Name:    "komisi_a.pdf",
		Content: minimalValidPDF,
	}).AssertOK().AssertInertia("Risalah/Show")

	item, err := model.Query[models.RisalahRapat]().WhereEq("judul", "Risalah Komisi A").First(client.Context())
	if err != nil {
		t.Fatal(err)
	}

	// Returning without revision note must fail validation
	client.ActingAs(&kFas).Post(fmt.Sprintf("/risalah/%d/verifikasi", item.ID), url.Values{
		"decision": {"return"},
		"catatan":  {""},
	}).AssertInvalid("catatan")

	// Returning with note -> Revisi + Notulis notified
	client.ActingAs(&kFas).Post(fmt.Sprintf("/risalah/%d/verifikasi", item.ID), url.Values{
		"decision": {"return"},
		"catatan":  {"Mohon lengkapi daftar hadir peserta rapat."},
	}).AssertRedirect(fmt.Sprintf("/risalah/%d", item.ID))

	client.AssertDatabaseHas("risalah_rapat", db.Values{
		"id":     item.ID,
		"status": models.StatusRevisi,
	})
	client.AssertDatabaseHas("notifikasi", db.Values{
		"user_id":    notulis.ID,
		"risalah_id": item.ID,
	})

	// Notulis resubmits revised PDF -> returns to Draft Dikirim
	client.ActingAs(&notulis).Upload(fmt.Sprintf("/risalah/%d/revisi", item.ID), url.Values{
		"judul":         {"Risalah Komisi A (Revisi)"},
		"tanggal_rapat": {"2026-12-04"},
	}, webtest.File{
		Field:   "file",
		Name:    "komisi_a_v2.pdf",
		Content: minimalValidPDF,
	}).AssertRedirect(fmt.Sprintf("/risalah/%d", item.ID))

	client.AssertDatabaseHas("risalah_rapat", db.Values{
		"id":     item.ID,
		"judul":  "Risalah Komisi A (Revisi)",
		"status": models.StatusDraftDikirim,
	})
}
