-- name: CreateUser :one
insert into users(name,email,password_hash)
values ($1,$2,$3)
returning id,name,email,created_at;

-- name: GetUserByEmail :one
select * from users
where email = $1;

-- name: GetUserById :one
select * from users
where id = $1;
