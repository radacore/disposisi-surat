package users

import (
	"strings"

	"go.laravel.com/auth"
	"go.laravel.com/db"
	"go.laravel.com/hash"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type UserRow struct {
	ID          int64   `json:"id"`
	RoleID      int64   `json:"role_id"`
	NamaRole    string  `json:"nama_role"`
	RoleLabel   string  `json:"role_label"`
	Username    string  `json:"username"`
	NamaLengkap string  `json:"nama_lengkap"`
	Email       *string `json:"email"`
}

type RoleSummary struct {
	ID        int64  `json:"id"`
	NamaRole  string `json:"nama_role"`
	RoleLabel string `json:"role_label"`
	UserCount int64  `json:"user_count"`
}

type UserFilters struct {
	Q      string `query:"q"`
	RoleID int64  `query:"role_id"`
}

type StoreUser struct {
	RoleID      int64   `json:"role_id"`
	Username    string  `json:"username" transform:"lowercase"`
	NamaLengkap string  `json:"nama_lengkap"`
	Email       *string `json:"email"`
	Password    string  `json:"password"`
}

func (f *StoreUser) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.RoleID, rule.Required, model.Exists[models.Role]("id")),
		rule.Field(&f.Username, rule.Required, rule.Min(3), rule.Max(100), model.Unique[models.User]()),
		rule.Field(&f.NamaLengkap, rule.Required, rule.Max(255)),
		rule.Field(&f.Email, rule.Email, rule.Max(255)),
		rule.Field(&f.Password, rule.Required, rule.Min(6), hash.Password),
	)
}

type UpdateUser struct {
	RoleID      int64   `json:"role_id"`
	Username    string  `json:"username" transform:"lowercase"`
	NamaLengkap string  `json:"nama_lengkap"`
	Email       *string `json:"email"`
	Password    *string `json:"password"`
}

func (f *UpdateUser) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.RoleID, rule.Required, model.Exists[models.Role]("id")),
		rule.Field(&f.Username, rule.Required, rule.Min(3), rule.Max(100)),
		rule.Field(&f.NamaLengkap, rule.Required, rule.Max(255)),
		rule.Field(&f.Email, rule.Email, rule.Max(255)),
		rule.Field(&f.Password, rule.Min(6), hash.Password),
	)
}

func Index(r *web.Request) *web.Response {
	if err := auth.Authorize(r, models.ManageUsers()); err != nil {
		return web.Fail(err)
	}

	filters, _ := r.Query[UserFilters]()
	q := strings.TrimSpace(filters.Q)

	sql := `
		select u.id, u.role_id, rl.nama_role, '' as role_label, u.username, u.nama_lengkap, u.email
		from users u
		join roles rl on rl.id = u.role_id
		where 1=1
	`
	var args []any
	if q != "" {
		like := "%" + strings.ToLower(q) + "%"
		sql += " and (lower(u.username) like ? or lower(u.nama_lengkap) like ? or lower(coalesce(u.email, '')) like ?)"
		args = append(args, like, like, like)
	}
	if filters.RoleID > 0 {
		sql += " and u.role_id = ?"
		args = append(args, filters.RoleID)
	}
	sql += " order by rl.id asc, u.nama_lengkap asc"

	rows, err := db.Select[UserRow](r, sql, args...)
	if err != nil {
		return web.Fail(err)
	}
	for i := range rows {
		rows[i].RoleLabel = models.RoleLabel(rows[i].NamaRole)
	}
	if rows == nil {
		rows = []UserRow{}
	}

	roles, err := db.Select[RoleSummary](r, `
		select rl.id, rl.nama_role, '' as role_label, count(u.id) as user_count
		from roles rl
		left join users u on u.role_id = rl.id
		group by rl.id, rl.nama_role
		order by rl.id asc
	`)
	if err != nil {
		return web.Fail(err)
	}
	for i := range roles {
		roles[i].RoleLabel = models.RoleLabel(roles[i].NamaRole)
	}

	return inertia.Render("Users/Index", inertia.Props{
		"users":   rows,
		"roles":   roles,
		"filters": filters,
	})
}

func Create(r *web.Request) *web.Response {
	if err := auth.Authorize(r, models.ManageUsers()); err != nil {
		return web.Fail(err)
	}

	roles, err := model.Query[models.Role]().OrderBy("id").Get(r)
	if err != nil {
		return web.Fail(err)
	}
	return inertia.Render("Users/Form", inertia.Props{
		"roles": roles,
	})
}

func Store(r *web.Request) *web.Response {
	if err := auth.Authorize(r, models.ManageUsers()); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[StoreUser]()
	if err != nil {
		return web.Fail(err)
	}

	hashed, err := hash.Make(r, form.Password)
	if err != nil {
		return web.Fail(err)
	}

	user := models.User{
		RoleID:      form.RoleID,
		Username:    strings.TrimSpace(form.Username),
		Password:    hashed,
		NamaLengkap: strings.TrimSpace(form.NamaLengkap),
		Email:       form.Email,
	}
	if err := model.Create(r, &user); err != nil {
		if db.IsUniqueViolation(err) {
			return web.Invalid("username", "Username sudah digunakan oleh akun lain.")
		}
		return web.Fail(err)
	}

	inertia.Flash(r, "success", "Pengguna baru berhasil ditambahkan.")
	return web.RedirectRoute("users.index")
}

func Edit(r *web.Request) *web.Response {
	if err := auth.Authorize(r, models.ManageUsers()); err != nil {
		return web.Fail(err)
	}

	target, err := model.FromRoute[models.User](r, "user")
	if err != nil {
		return web.Fail(err)
	}
	roles, err := model.Query[models.Role]().OrderBy("id").Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Users/Form", inertia.Props{
		"editUser": target,
		"roles":    roles,
	})
}

func Update(r *web.Request) *web.Response {
	if err := auth.Authorize(r, models.ManageUsers()); err != nil {
		return web.Fail(err)
	}

	target, err := model.FromRoute[models.User](r, "user")
	if err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[UpdateUser]()
	if err != nil {
		return web.Fail(err)
	}

	dup, err := db.Table("users").
		Where("username", "=", strings.TrimSpace(form.Username)).
		Where("id", "!=", target.ID).
		Exists(r)
	if err != nil {
		return web.Fail(err)
	}
	if dup {
		return web.Invalid("username", "Username sudah digunakan oleh akun lain.")
	}

	// Prevent demoting the last admin
	if target.HasRole(r, models.RoleAdmin) {
		newRole, err := model.Find[models.Role](r, form.RoleID)
		if err != nil {
			return web.Fail(err)
		}
		if newRole.NamaRole != models.RoleAdmin {
			adminCount, err := db.Table("users").Where("role_id", "=", target.RoleID).Count(r)
			if err != nil {
				return web.Fail(err)
			}
			if adminCount <= 1 {
				return web.Invalid("role_id", "Tidak dapat mengubah peran Administrator terakhir.")
			}
		}
	}

	target.RoleID = form.RoleID
	target.Username = strings.TrimSpace(form.Username)
	target.NamaLengkap = strings.TrimSpace(form.NamaLengkap)
	target.Email = form.Email

	if form.Password != nil && strings.TrimSpace(*form.Password) != "" {
		hashed, err := hash.Make(r, *form.Password)
		if err != nil {
			return web.Fail(err)
		}
		target.Password = hashed
	}

	if err := model.Save(r, &target); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "success", "Data pengguna berhasil diperbarui.")
	return web.RedirectRoute("users.index")
}

func Destroy(r *web.Request) *web.Response {
	if err := auth.Authorize(r, models.ManageUsers()); err != nil {
		return web.Fail(err)
	}

	target, err := model.FromRoute[models.User](r, "user")
	if err != nil {
		return web.Fail(err)
	}

	current := models.CurrentUser(r)
	if target.ID == current.ID {
		inertia.Flash(r, "error", "Anda tidak dapat menghapus akun Anda sendiri yang sedang aktif.")
		return web.RedirectRoute("users.index")
	}

	if target.HasRole(r, models.RoleAdmin) {
		adminCount, err := db.Table("users").Where("role_id", "=", target.RoleID).Count(r)
		if err != nil {
			return web.Fail(err)
		}
		if adminCount <= 1 {
			inertia.Flash(r, "error", "Tidak dapat menghapus Administrator terakhir di dalam sistem.")
			return web.RedirectRoute("users.index")
		}
	}

	if err := model.Delete(r, &target); err != nil {
		if db.FailureOf(err) == db.ForeignKeyViolation {
			inertia.Flash(r, "error", "Akun tidak dapat dihapus karena masih memiliki riwayat dokumen atau tracking.")
			return web.RedirectRoute("users.index")
		}
		return web.Fail(err)
	}

	inertia.Flash(r, "success", "Pengguna berhasil dihapus.")
	return web.RedirectRoute("users.index")
}
