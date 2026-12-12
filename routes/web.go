package routes

import (
	"net/http"

	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/routing"
	"go.laravel.com/web"

	"app/handlers/dashboard"
	"app/handlers/notifications"
	"app/handlers/risalah"
	"app/handlers/risalahfiles"
	"app/handlers/risalahreleases"
	"app/handlers/risalahrevisions"
	"app/handlers/risalahverifications"
	"app/handlers/sessions"
	"app/handlers/users"
)

func Web(route *routing.Router, cfg *config.Config) {
	route.Get("/", func(r *web.Request) *web.Response {
		if auth.Check(r) {
			return web.RedirectRoute("dashboard")
		}
		return web.RedirectRoute("login")
	})

	route.Middleware(auth.RedirectIfAuthenticated{}).Group(func(route *routing.Router) {
		route.Get("/login", sessions.Create).Name("login")
		route.Post("/login", sessions.Store)
	})

	route.Middleware(auth.Authenticate{}).Group(func(route *routing.Router) {
		route.Post("/logout", sessions.Destroy).Name("logout")
		route.Get("/dashboard", dashboard.Show).Name("dashboard")

		// Admin User & Role Management
		route.Get("/users", users.Index).Name("users.index")
		route.Get("/users/create", users.Create).Name("users.create")
		route.Post("/users", users.Store).Name("users.store")
		route.Get("/users/{user}/edit", users.Edit).Name("users.edit")
		route.Put("/users/{user}", users.Update).Name("users.update")
		route.Delete("/users/{user}", users.Destroy).Name("users.destroy")

		// Risalah Rapat Workflow
		route.Get("/risalah", risalah.Index).Name("risalah.index")
		route.Get("/risalah/create", risalah.Create).Name("risalah.create")
		route.Post("/risalah", risalah.Store).Name("risalah.store")
		route.Get("/risalah/{risalah}", risalah.Show).Name("risalah.show")
		route.Post("/risalah/{risalah}/revisi", risalahrevisions.Store).Name("risalah.revisi")
		route.Post("/risalah/{risalah}/verifikasi", risalahverifications.Store).Name("risalah.verifikasi")
		route.Post("/risalah/{risalah}/rilis", risalahreleases.Store).Name("risalah.rilis")
		route.Get("/risalah/{risalah}/file", risalahfiles.Show).Name("risalah.file")
		route.Get("/risalah/{risalah}/download", risalahfiles.Download).Name("risalah.download")

		// Internal Notifications
		route.Get("/notifikasi", notifications.Index).Name("notifikasi.index")
		route.Post("/notifikasi/baca-semua", notifications.MarkAll).Name("notifikasi.markAll")
		route.Post("/notifikasi/{notifikasi}/baca", notifications.Update).Name("notifikasi.read")
	})

	route.Fallback(func(*web.Request) *web.Response {
		return web.Abort(http.StatusNotFound)
	})
}
