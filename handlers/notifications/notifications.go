package notifications

import (
	"net/http"

	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

func Index(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	items, err := actions.ListNotifications(r, user.ID, 100)
	if err != nil {
		return web.Fail(err)
	}
	unread, _ := actions.UnreadNotificationCount(r, user.ID)

	return inertia.Render("Notifications/Index", inertia.Props{
		"notifications": items,
		"unreadCount":   unread,
	})
}

func Update(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	notifID, err := r.PathInt("notifikasi")
	if err != nil {
		return web.Fail(err)
	}

	risalahID, err := actions.MarkNotificationRead(r, user.ID, notifID)
	if db.IsNotFound(err) {
		return web.Abort(http.StatusNotFound)
	}
	if err != nil {
		return web.Abort(http.StatusForbidden)
	}

	return web.RedirectRoute("risalah.show", "risalah", risalahID)
}

func MarkAll(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if err := actions.MarkAllNotificationsRead(r, user.ID); err != nil {
		return web.Fail(err)
	}
	inertia.Flash(r, "success", "Semua notifikasi telah ditandai sudah dibaca.")
	return web.Back()
}
