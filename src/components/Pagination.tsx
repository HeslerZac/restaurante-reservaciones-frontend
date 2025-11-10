type Props = {
  page: number
  pageSize: number
  total: number
  onPage: (p: number) => void
}

export const Pagination = ({ page, pageSize, total, onPage }: Props) => {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  return (
    <div className="flex items-center gap-2 text-sm">
      <button className="btn-outline" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        Anterior
      </button>
      <span>
        Página {page} de {pages}
      </span>
      <button className="btn-outline" disabled={page >= pages} onClick={() => onPage(page + 1)}>
        Siguiente
      </button>
    </div>
  )
}

