package actions

import (
	"context"
	"errors"
	"fmt"
	"io"

	"go.laravel.com/storage"
	"go.laravel.com/web"
)

const MaxPDFSizeBytes = 10 << 20 // 10 MiB

var (
	ErrPDFRequired = errors.New("file risalah berformat PDF wajib diunggah")
	ErrPDFInvalid  = errors.New("file harus berupa dokumen PDF yang valid")
	ErrPDFTooLarge = errors.New("ukuran file PDF maksimal 10 MB")
)

func ValidateAndStorePDF(ctx context.Context, upload *web.Upload) (string, error) {
	if upload == nil {
		return "", ErrPDFRequired
	}
	if upload.Size <= 0 || upload.Size > MaxPDFSizeBytes {
		return "", ErrPDFTooLarge
	}
	if upload.ContentType() != "application/pdf" {
		return "", ErrPDFInvalid
	}

	f, err := upload.Open()
	if err != nil {
		return "", fmt.Errorf("open uploaded pdf: %w", err)
	}
	header := make([]byte, 5)
	n, _ := io.ReadFull(f, header)
	_ = f.Close()
	if n < 5 || string(header) != "%PDF-" {
		return "", ErrPDFInvalid
	}

	path, err := upload.Store(ctx, storage.From(ctx), "risalah")
	if err != nil {
		return "", fmt.Errorf("store pdf on private disk: %w", err)
	}
	return path, nil
}

func DeleteStoredPDF(ctx context.Context, path string) {
	if path == "" {
		return
	}
	_ = storage.Delete(ctx, path)
}
