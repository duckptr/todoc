import { useEffect } from 'react'

export default function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = `${title} | todoc 강원 건강지도`
  }, [title])
}
