import React from 'react'

type Props = { open: boolean; onClose: () => void; title?: string; children: React.ReactNode }

export const Modal = ({ open, onClose, title, children }: Props) => {
  if (!open) return null
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
      <div className="bg-white w-full max-w-lg rounded shadow-lg">
        <div className="flex items-center justify-between p-3 border-b">
          <div className="font-medium">{title}</div>
          <button className="btn-outline" onClick={onClose}>Cerrar</button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  )
}

