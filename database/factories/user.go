package factories

import (
	"go.laravel.com/factory"

	"app/models"
)

var User = factory.New(func(fake *factory.Faker) models.User {
	email := fake.Unique().Email()
	return models.User{
		Username:    fake.Unique().UserName(),
		NamaLengkap: fake.Name(),
		Email:       &email,
		Password:    fake.Password(),
	}
})
