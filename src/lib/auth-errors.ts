import type { AuthError } from '@supabase/supabase-js'

export const NETWORK_ERROR = "Couldn't reach the server. Check your connection and try again."

export function errorMessage(error: AuthError) {
  switch (error.code) {
    case 'invalid_credentials':
      return 'Incorrect email or password.'
    case 'email_not_confirmed':
      return 'Please confirm your email address before signing in.'
    case 'weak_password':
      return 'Please choose a stronger password.'
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return 'Too many attempts. Please wait a few minutes and try again.'
  }
  if (error.name === 'AuthRetryableFetchError') return NETWORK_ERROR
  return error.message
}
