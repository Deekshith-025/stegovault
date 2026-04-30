export function getApiErrorMessage(error, fallback = 'Request failed') {
  const detail = error?.response?.data?.detail

  if (typeof detail === 'string' && detail.trim()) return detail

  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0]
    if (typeof first === 'string' && first.trim()) return first
    if (first && typeof first === 'object') {
      if (typeof first.msg === 'string' && first.msg.trim()) return first.msg
      if (typeof first.message === 'string' && first.message.trim()) return first.message
    }
  }

  if (detail && typeof detail === 'object') {
    if (typeof detail.msg === 'string' && detail.msg.trim()) return detail.msg
    if (typeof detail.message === 'string' && detail.message.trim()) return detail.message
  }

  if (typeof error?.message === 'string' && error.message.trim()) return error.message

  return fallback
}