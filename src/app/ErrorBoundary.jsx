import { Button, Card, CardContent, Stack, Typography } from '@mui/material'
import { Component } from 'react'
import { STORAGE_KEY } from '../data/seed.js'

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null, info: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    // Ensure we capture details for debugging (especially in dev)
    // eslint-disable-next-line no-console
    console.error('UI crashed:', error)
    // eslint-disable-next-line no-console
    console.error('Component stack:', info?.componentStack)
    this.setState({ info })
  }

  render() {
    if (this.state.error) {
      const showDetails = import.meta?.env?.DEV
      return (
        <Card>
          <CardContent>
            <Stack spacing={1.25}>
              <Typography sx={{ fontWeight: 900, fontSize: 18 }}>
                Something went wrong
              </Typography>
              <Typography variant="body2" color="text.secondary">
                The screen crashed due to a runtime error. Try reloading; if it keeps happening,
                tell me what you clicked right before it happened.
              </Typography>
              {showDetails && (
                <Stack spacing={0.5} sx={{ p: 1.25, borderRadius: 2.5, bgcolor: '#0b1220' }}>
                  <Typography
                    sx={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}
                    variant="body2"
                    color="#e5e7eb"
                  >
                    {String(this.state.error?.message || this.state.error)}
                  </Typography>
                  {!!this.state.error?.stack && (
                    <Typography
                      sx={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', whiteSpace: 'pre-wrap' }}
                      variant="caption"
                      color="#94a3b8"
                    >
                      {this.state.error.stack}
                    </Typography>
                  )}
                  {!!this.state.info?.componentStack && (
                    <Typography
                      sx={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', whiteSpace: 'pre-wrap' }}
                      variant="caption"
                      color="#64748b"
                    >
                      {this.state.info.componentStack}
                    </Typography>
                  )}
                </Stack>
              )}
              <Button variant="contained" onClick={() => window.location.reload()}>
                Reload
              </Button>
              <Button
                variant="outlined"
                onClick={() => {
                  try {
                    localStorage.removeItem(STORAGE_KEY)
                  } finally {
                    window.location.reload()
                  }
                }}
              >
                Reset Data & Reload
              </Button>
            </Stack>
          </CardContent>
        </Card>
      )
    }

    return this.props.children
  }
}

