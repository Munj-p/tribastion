import { useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import ProcessingAnimation from '../components/ProcessingAnimation'

export default function ProcessingView() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const fileId = params.get('fileId')

  useEffect(() => {
    const t = setTimeout(() => {
      navigate(`/admin/files/${fileId || '1'}`)
    }, 2500)
    return () => clearTimeout(t)
  }, [navigate, fileId])

  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <ProcessingAnimation message="Scanning file for sensitive data..." />
    </div>
  )
}
