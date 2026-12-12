package models

const (
	RoleAdmin            = "admin"
	RoleNotulis          = "notulis"
	RoleKabagFasilitasi  = "kabag_fasilitasi"
	RoleKabagPersidangan = "kabag_persidangan"
	RoleSekwan           = "sekwan"
	RolePenerima         = "penerima"
)

var AllRoles = []string{
	RoleAdmin,
	RoleNotulis,
	RoleKabagFasilitasi,
	RoleKabagPersidangan,
	RoleSekwan,
	RolePenerima,
}

type Role struct {
	ID       int64  `json:"id"`
	NamaRole string `json:"nama_role"`
}

func RoleLabel(namaRole string) string {
	switch namaRole {
	case RoleAdmin:
		return "Administrator"
	case RoleNotulis:
		return "Notulis"
	case RoleKabagFasilitasi:
		return "Kabag Fasilitasi"
	case RoleKabagPersidangan:
		return "Kabag Persidangan"
	case RoleSekwan:
		return "Sekretaris Dewan (Sekwan)"
	case RolePenerima:
		return "Penerima (Pimpinan & Anggota DPRD)"
	default:
		return namaRole
	}
}
