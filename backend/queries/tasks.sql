-- name: CreateTask :one
insert into tasks(user_id,title,description,status,priority,due_date)
values($1,$2,$3,$4,$5,$6)
returning *;

-- name: GetTaskById :one
select * from tasks
where id=$1 and user_id=$2;

-- name: ListTasks :many
SELECT * FROM tasks
WHERE
    user_id = $1
    AND ($2::text = '' OR status = $2)
    AND ($3::text = '' OR priority = $3)
    AND ($4::text = '' OR title ILIKE '%' || $4 || '%' OR description ILIKE '%' || $4 || '%')
ORDER BY
    CASE WHEN $5::text = 'due_date_asc'   THEN due_date END ASC NULLS LAST,
    CASE WHEN $5::text = 'due_date_desc'  THEN due_date END DESC NULLS LAST,
    CASE WHEN $5::text = 'created_at_asc' THEN created_at END ASC,
    created_at DESC
LIMIT $6 OFFSET $7;

-- name: UpdateTasks :one
Update tasks
set title = $3,
    description = $4,
    status = $5,
    priority = $6,
    due_date = $7,
    updated_at = NOW()
where id = $1 and user_id = $2
returning *;

-- name: UpdateTasksStatus :one
Update tasks
set status = $3,
    updated_at = NOW()
where id = $1 and user_id = $2
returning *;

-- name: DeleteTasks :exec
Delete from tasks
where id = $1 and user_id = $2;
