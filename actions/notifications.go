package actions

import (
	"context"
	"fmt"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/models"
)

type NotificationItem struct {
	ID           int64     `json:"id"`
	UserID       int64     `json:"user_id"`
	RisalahID    int64     `json:"risalah_id"`
	RisalahJudul string    `json:"risalah_judul"`
	Pesan        string    `json:"pesan"`
	IsDibaca     bool      `json:"is_dibaca"`
	TglKirim     time.Time `json:"tgl_kirim"`
}

func NotifyUser(ctx context.Context, userID, risalahID int64, pesan string) error {
	now := date.Now(ctx)
	n := models.Notifikasi{
		UserID:    userID,
		RisalahID: risalahID,
		Pesan:     pesan,
		IsDibaca:  false,
		TglKirim:  now,
	}
	return model.Create(ctx, &n)
}

func NotifyUsers(ctx context.Context, userIDs []int64, risalahID int64, pesan string) error {
	seen := make(map[int64]struct{}, len(userIDs))
	now := date.Now(ctx)
	rows := make([]db.Values, 0, len(userIDs))
	for _, uid := range userIDs {
		if _, ok := seen[uid]; ok {
			continue
		}
		seen[uid] = struct{}{}
		rows = append(rows, db.Values{
			"user_id":    uid,
			"risalah_id": risalahID,
			"pesan":      pesan,
			"is_dibaca":  false,
			"tgl_kirim":  now,
		})
	}
	if len(rows) == 0 {
		return nil
	}
	return db.Table("notifikasi").Insert(ctx, rows...)
}

func NotifyRole(ctx context.Context, roleName string, risalahID int64, pesan string) error {
	type idRow struct {
		ID int64 `json:"id"`
	}
	users, err := db.Select[idRow](
		ctx,
		"select u.id from users u join roles r on r.id = u.role_id where r.nama_role = ?",
		roleName,
	)
	if err != nil {
		return fmt.Errorf("lookup role users %s: %w", roleName, err)
	}
	ids := make([]int64, 0, len(users))
	for _, u := range users {
		ids = append(ids, u.ID)
	}
	return NotifyUsers(ctx, ids, risalahID, pesan)
}

func UnreadNotificationCount(ctx context.Context, userID int64) (int, error) {
	return db.Table("notifikasi").
		Where("user_id", "=", userID).
		Where("is_dibaca", "=", false).
		Count(ctx)
}

func ListNotifications(ctx context.Context, userID int64, limit int) ([]NotificationItem, error) {
	query := `
		select n.id, n.user_id, n.risalah_id, r.judul as risalah_judul, n.pesan, n.is_dibaca, n.tgl_kirim
		from notifikasi n
		join risalah_rapat r on r.id = n.risalah_id
		where n.user_id = ?
		order by n.is_dibaca asc, n.tgl_kirim desc, n.id desc
	`
	if limit > 0 {
		items, err := db.Select[NotificationItem](ctx, query+" limit ?", userID, limit)
		if err != nil {
			return nil, err
		}
		if items == nil {
			return []NotificationItem{}, nil
		}
		return items, nil
	}
	items, err := db.Select[NotificationItem](ctx, query, userID)
	if err != nil {
		return nil, err
	}
	if items == nil {
		return []NotificationItem{}, nil
	}
	return items, nil
}

func MarkNotificationRead(ctx context.Context, userID, notifID int64) (int64, error) {
	notif, err := model.Find[models.Notifikasi](ctx, notifID)
	if err != nil {
		return 0, err
	}
	if notif.UserID != userID {
		return 0, fmt.Errorf("unauthorized notification access")
	}
	if !notif.IsDibaca {
		if _, err := db.Exec(ctx, "update notifikasi set is_dibaca = true where id = ? and user_id = ?", notifID, userID); err != nil {
			return 0, err
		}
	}
	return notif.RisalahID, nil
}

func MarkAllNotificationsRead(ctx context.Context, userID int64) error {
	_, err := db.Exec(ctx, "update notifikasi set is_dibaca = true where user_id = ? and is_dibaca = false", userID)
	return err
}
