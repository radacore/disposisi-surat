package feature_test

import (
	"fmt"
	"net/url"
	"testing"

	"go.laravel.com/db"
	"go.laravel.com/hash"
	"go.laravel.com/laraveltest"
	"go.laravel.com/model"

	"app/models"
	"app/tests"
)

func makeUserWithRole(t *testing.T, client *laraveltest.Client, roleName, username, nama string) models.User {
	t.Helper()
	role, err := model.Query[models.Role]().WhereEq("nama_role", roleName).First(client.Context())
	if err != nil {
		t.Fatalf("find role %s: %v", roleName, err)
	}
	hashed, err := hash.Make(client.Context(), "secret123")
	if err != nil {
		t.Fatalf("hash password: %v", err)
	}
	email := username + "@dprd.sulselprov.go.id"
	u := models.User{
		RoleID:      role.ID,
		Username:    username,
		Password:    hashed,
		NamaLengkap: nama,
		Email:       &email,
	}
	if err := model.Create(client.Context(), &u); err != nil {
		t.Fatalf("create user %s: %v", username, err)
	}
	return u
}

func TestGuestIsRedirectedToLogin(t *testing.T) {
	client := tests.New(t)

	client.Get("/").AssertRedirect("/login")
	client.Get("/dashboard").AssertRedirect("/login")
	client.Get("/risalah").AssertRedirect("/login")
	client.Get("/users").AssertRedirect("/login")
	client.Get("/login").AssertOK().AssertInertia("Auth/Login")
}

func TestUserCanLoginWithUsernameAndLogout(t *testing.T) {
	client := tests.New(t)
	notulis := makeUserWithRole(t, client, models.RoleNotulis, "notulis_uji", "Notulis Pengujian")

	// Wrong password fails validation on username field
	client.Post("/login", url.Values{
		"username": {notulis.Username},
		"password": {"salah"},
	}).AssertInvalid("username")

	// Valid credentials redirect to dashboard
	client.Post("/login", url.Values{
		"username": {notulis.Username},
		"password": {"secret123"},
	}).AssertRedirect("/dashboard")

	client.Get("/dashboard").AssertOK().AssertInertia("Dashboard")

	// Logout redirects to login
	client.Post("/logout", nil).AssertRedirect("/login")
	client.Get("/dashboard").AssertRedirect("/login")
}

func TestAdminCanManageUsersAndGuardsApply(t *testing.T) {
	client := tests.New(t)
	admin := makeUserWithRole(t, client, models.RoleAdmin, "admin_uji", "Admin Pengujian")
	notulis := makeUserWithRole(t, client, models.RoleNotulis, "notulis_nonadmin", "Notulis Non Admin")

	// Non-admin is forbidden from /users
	client.ActingAs(&notulis).Get("/users").AssertForbidden()

	// Admin can list users
	client.ActingAs(&admin).Get("/users").AssertOK().AssertInertia("Users/Index")

	// Admin creates a new user
	rolePenerima, err := model.Query[models.Role]().WhereEq("nama_role", models.RolePenerima).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	client.ActingAs(&admin).Post("/users", url.Values{
		"role_id":      {fmt.Sprint(rolePenerima.ID)},
		"username":     {"anggota_baru"},
		"nama_lengkap": {"Anggota DPRD Baru"},
		"email":        {"baru@dprd.sulselprov.go.id"},
		"password":     {"password123"},
	}).AssertRedirect("/users")

	client.AssertDatabaseHas("users", db.Values{
		"username":     "anggota_baru",
		"nama_lengkap": "Anggota DPRD Baru",
	})

	created, err := model.Query[models.User]().WhereEq("username", "anggota_baru").First(client.Context())
	if err != nil {
		t.Fatal(err)
	}

	// Admin cannot delete self (redirects back and record still exists)
	client.ActingAs(&admin).Delete(fmt.Sprintf("/users/%d", admin.ID)).AssertRedirect("/users")
	client.AssertDatabaseHas("users", db.Values{"id": admin.ID})

	// Admin can delete other user
	client.ActingAs(&admin).Delete(fmt.Sprintf("/users/%d", created.ID)).AssertRedirect("/users")
	client.AssertDatabaseMissing("users", db.Values{"id": created.ID})
}
