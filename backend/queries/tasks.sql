-- name: CreateTask :one
insert into tasks(title,description,status,priority,due_date)
values($1,$2,$3,$4,$5)
returning *;

-- name: GetTaskById :one
select * from tasks
where id=$1;

-- name: ListTasks :many
SELECT * FROM tasks
WHERE
    ($1::text = '' OR status = $1)
    AND ($2::text = '' OR priority = $2)
    AND ($3::text = '' OR title ILIKE '%' || $3 || '%' OR description ILIKE '%' || $3 || '%')
ORDER BY
    CASE WHEN $4::text = 'due_date_asc'   THEN due_date END ASC NULLS LAST,
    CASE WHEN $4::text = 'due_date_desc'  THEN due_date END DESC NULLS LAST,
    CASE WHEN $4::text = 'created_at_asc' THEN created_at END ASC,
    created_at DESC
LIMIT $5 OFFSET $6;

-- name: UpdateTasks :one
Update tasks
set title = $2,
    description = $3,
    status = $4,
    priority = $5,
    due_date = $6,
    updated_at = NOW()
where id = $1
returning *;

-- name: UpdateTasksStatus :one
Update tasks
set status = $2,
    updated_at = NOW()
where id = $1
returning *;

-- name: DeleteTasks :exec
Delete from tasks
where id = $1;
