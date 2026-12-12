package dashboard

import (
	"time"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

type SummaryItem struct {
	ID           int64     `json:"id"`
	Judul        string    `json:"judul"`
	TanggalRapat date.Date `json:"tanggal_rapat"`
	Status       string    `json:"status"`
	TglUpload    time.Time `json:"tgl_upload"`
	UpdatedAt    time.Time `json:"updated_at"`
	UploaderNama string    `json:"uploader_nama"`
	IsDibaca     *bool     `json:"is_dibaca"`
}

type StatusCount struct {
	Status string `json:"status"`
	Total  int64  `json:"total"`
}

type RecentTracking struct {
	ID           int64     `json:"id"`
	RisalahID    int64     `json:"risalah_id"`
	RisalahJudul string    `json:"risalah_judul"`
	Status       string    `json:"status"`
	ActorNama    string    `json:"actor_nama"`
	TglUpdate    time.Time `json:"tgl_update"`
}

func Show(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	role := user.RoleName(r)

	var totalRisalah int
	var pendingCount int
	var selesaiCount int
	var revisiCount int
	var totalUsers int
	var totalDistribusi int
	var totalDibaca int
	var actionQueue []SummaryItem
	var recentRisalah []SummaryItem
	var statusBreakdown []StatusCount
	var recentTrackings []RecentTracking

	unreadNotif, _ := actions.UnreadNotificationCount(r, user.ID)

	if role == models.RolePenerima {
		totalRisalah, _ = db.Table("distribusi_risalah").Where("penerima_id", "=", user.ID).Count(r)
		pendingCount, _ = db.Table("distribusi_risalah").Where("penerima_id", "=", user.ID).Where("is_dibaca", "=", false).Count(r)
		selesaiCount, _ = db.Table("distribusi_risalah").Where("penerima_id", "=", user.ID).Where("is_dibaca", "=", true).Count(r)
		totalDistribusi = totalRisalah
		totalDibaca = selesaiCount

		statusBreakdown = []StatusCount{
			{Status: models.StatusDibaca, Total: int64(selesaiCount)},
			{Status: models.StatusTerkirim, Total: int64(pendingCount)},
		}

		actionQueue, _ = db.Select[SummaryItem](r, `
			select r.id, r.judul, r.tanggal_rapat, r.status, r.tgl_upload, r.updated_at,
			       u.nama_lengkap as uploader_nama, d.is_dibaca
			from distribusi_risalah d
			join risalah_rapat r on r.id = d.risalah_id
			join users u on u.id = r.user_id
			where d.penerima_id = ? and d.is_dibaca = false
			order by r.updated_at desc, r.id desc
			limit 8
		`, user.ID)

		recentRisalah, _ = db.Select[SummaryItem](r, `
			select r.id, r.judul, r.tanggal_rapat, r.status, r.tgl_upload, r.updated_at,
			       u.nama_lengkap as uploader_nama, d.is_dibaca
			from distribusi_risalah d
			join risalah_rapat r on r.id = d.risalah_id
			join users u on u.id = r.user_id
			where d.penerima_id = ?
			order by r.updated_at desc, r.id desc
			limit 8
		`, user.ID)

		recentTrackings, _ = db.Select[RecentTracking](r, `
			select t.id, t.risalah_id, r.judul as risalah_judul, t.status, u.nama_lengkap as actor_nama, t.tgl_update
			from tracking t
			join risalah_rapat r on r.id = t.risalah_id
			join distribusi_risalah d on d.risalah_id = r.id and d.penerima_id = ?
			join users u on u.id = t.user_id
			order by t.tgl_update desc, t.id desc
			limit 8
		`, user.ID)
	} else {
		totalRisalah, _ = db.Table("risalah_rapat").Count(r)
		revisiCount, _ = db.Table("risalah_rapat").Where("status", "=", models.StatusRevisi).Count(r)
		selesaiCount, _ = db.Table("risalah_rapat").WhereIn("status", []string{models.StatusTerkirim, models.StatusDibaca}).Count(r)
		totalDistribusi, _ = db.Table("distribusi_risalah").Count(r)
		totalDibaca, _ = db.Table("distribusi_risalah").Where("is_dibaca", "=", true).Count(r)
		totalUsers, _ = db.Table("users").Count(r)

		statusBreakdown, _ = db.Select[StatusCount](r, `
			select status, count(*) as total
			from risalah_rapat
			group by status
		`)

		switch role {
		case models.RoleNotulis:
			pendingCount, _ = db.Table("risalah_rapat").Where("user_id", "=", user.ID).Where("status", "=", models.StatusRevisi).Count(r)
			actionQueue, _ = db.Select[SummaryItem](r, `
				select r.id, r.judul, r.tanggal_rapat, r.status, r.tgl_upload, r.updated_at,
				       u.nama_lengkap as uploader_nama, null::boolean as is_dibaca
				from risalah_rapat r
				join users u on u.id = r.user_id
				where r.user_id = ? and r.status = ?
				order by r.updated_at desc, r.id desc
				limit 8
			`, user.ID, models.StatusRevisi)
		case models.RoleKabagFasilitasi:
			pendingCount, _ = db.Table("risalah_rapat").Where("status", "=", models.StatusDraftDikirim).Count(r)
			actionQueue, _ = db.Select[SummaryItem](r, `
				select r.id, r.judul, r.tanggal_rapat, r.status, r.tgl_upload, r.updated_at,
				       u.nama_lengkap as uploader_nama, null::boolean as is_dibaca
				from risalah_rapat r
				join users u on u.id = r.user_id
				where r.status = ?
				order by r.updated_at desc, r.id desc
				limit 8
			`, models.StatusDraftDikirim)
		case models.RoleKabagPersidangan:
			pendingCount, _ = db.Table("risalah_rapat").WhereIn("status", []string{models.StatusReviewFasilitasi, models.StatusReviewPersidangan}).Count(r)
			actionQueue, _ = db.Select[SummaryItem](r, `
				select r.id, r.judul, r.tanggal_rapat, r.status, r.tgl_upload, r.updated_at,
				       u.nama_lengkap as uploader_nama, null::boolean as is_dibaca
				from risalah_rapat r
				join users u on u.id = r.user_id
				where r.status in (?, ?)
				order by r.updated_at desc, r.id desc
				limit 8
			`, models.StatusReviewFasilitasi, models.StatusReviewPersidangan)
		case models.RoleSekwan:
			pendingCount, _ = db.Table("risalah_rapat").Where("status", "=", models.StatusMenungguPersetujuanSekwan).Count(r)
			actionQueue, _ = db.Select[SummaryItem](r, `
				select r.id, r.judul, r.tanggal_rapat, r.status, r.tgl_upload, r.updated_at,
				       u.nama_lengkap as uploader_nama, null::boolean as is_dibaca
				from risalah_rapat r
				join users u on u.id = r.user_id
				where r.status = ?
				order by r.updated_at desc, r.id desc
				limit 8
			`, models.StatusMenungguPersetujuanSekwan)
		}

		recentRisalah, _ = db.Select[SummaryItem](r, `
			select r.id, r.judul, r.tanggal_rapat, r.status, r.tgl_upload, r.updated_at,
			       u.nama_lengkap as uploader_nama, null::boolean as is_dibaca
			from risalah_rapat r
			join users u on u.id = r.user_id
			order by r.updated_at desc, r.id desc
			limit 8
		`)

		recentTrackings, _ = db.Select[RecentTracking](r, `
			select t.id, t.risalah_id, r.judul as risalah_judul, t.status, u.nama_lengkap as actor_nama, t.tgl_update
			from tracking t
			join risalah_rapat r on r.id = t.risalah_id
			join users u on u.id = t.user_id
			order by t.tgl_update desc, t.id desc
			limit 8
		`)
	}

	if actionQueue == nil {
		actionQueue = []SummaryItem{}
	}
	if recentRisalah == nil {
		recentRisalah = []SummaryItem{}
	}
	if statusBreakdown == nil {
		statusBreakdown = []StatusCount{}
	}
	if recentTrackings == nil {
		recentTrackings = []RecentTracking{}
	}

	return inertia.Render("Dashboard", inertia.Props{
		"stats": map[string]int{
			"total_risalah":    totalRisalah,
			"pending":          pendingCount,
			"revisi":           revisiCount,
			"selesai":          selesaiCount,
			"total_users":      totalUsers,
			"unread_notif":     unreadNotif,
			"total_distribusi": totalDistribusi,
			"total_dibaca":     totalDibaca,
		},
		"actionQueue":     actionQueue,
		"recentRisalah":   recentRisalah,
		"statusBreakdown": statusBreakdown,
		"recentTrackings": recentTrackings,
	})
}
