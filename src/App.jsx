import { useEffect, useRef, useState } from 'react'

const insights = [
    {
        label: 'Net cashflow',
        value: '$128.4K',
        delta: '+12.8%',
        tone: 'positive'
    },
    {
        label: 'Risk score',
        value: 'Low',
        delta: '-4.2%',
        tone: 'neutral'
    },
    {
        label: 'Treasury runway',
        value: '18 mo',
        delta: '+2.1%',
        tone: 'positive'
    }
]

const movements = [
    { name: 'Payments cleared', amount: '+$42,800', status: 'Completed' },
    { name: 'Vendor escrow', amount: '-$8,150', status: 'Pending review' },
    { name: 'New revenue contract', amount: '+$18,900', status: 'Forecasting' }
]

const GOOGLE_USERINFO_URL = 'https://openidconnect.googleapis.com/v1/userinfo'
const GOOGLE_SCOPES = 'openid email profile'

function decodeJwt(token) {
    if (!token) {
        return null
    }

    try {
        const payload = token.split('.')[1]
        if (!payload) {
            return null
        }

        const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
        const json = decodeURIComponent(
            atob(base64)
                .split('')
                .map((char) => `%${`00${char.charCodeAt(0).toString(16)}`.slice(-2)}`)
                .join('')
        )

        return JSON.parse(json)
    } catch (error) {
        return null
    }
}

async function fetchGoogleUserInfo(accessToken) {
    const response = await fetch(GOOGLE_USERINFO_URL, {
        headers: {
            Authorization: `Bearer ${accessToken}`
        }
    })

    if (!response.ok) {
        throw new Error('Unable to fetch Google user info.')
    }

    return response.json()
}

function App() {
    const [authState, setAuthState] = useState({
        status: 'idle',
        user: null,
        accessToken: null,
        error: ''
    })
    const [googleSdkReady, setGoogleSdkReady] = useState(false)
    const googleButtonRef = useRef(null)
    const tokenClientRef = useRef(null)
    const idTokenPayloadRef = useRef(null)
    const googleButtonRenderedRef = useRef(false)
    const initializedRef = useRef(false)

    useEffect(() => {
        if (initializedRef.current) {
            return
        }

        initializedRef.current = true

        const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID

        if (!clientId) {
            setAuthState((current) => ({
                ...current,
                status: 'error',
                error: 'Set VITE_GOOGLE_CLIENT_ID in your .env.local file to enable Google sign-in.'
            }))
            return
        }

        if (!window.google?.accounts?.id || !window.google.accounts.oauth2) {
            setAuthState((current) => ({
                ...current,
                status: 'error',
                error: 'Google Identity Services SDK failed to load. Check the script tag in index.html.'
            }))
            return
        }

        tokenClientRef.current = window.google.accounts.oauth2.initTokenClient({
            client_id: clientId,
            scope: GOOGLE_SCOPES,
            callback: async (tokenResponse) => {
                try {
                    setAuthState((current) => ({
                        ...current,
                        status: 'fetching',
                        error: ''
                    }))

                    const userInfo = await fetchGoogleUserInfo(tokenResponse.access_token)

                    setAuthState({
                        status: 'authenticated',
                        accessToken: tokenResponse.access_token,
                        user: {
                            ...(idTokenPayloadRef.current || {}),
                            ...userInfo
                        },
                        error: ''
                    })
                } catch (error) {
                    setAuthState((current) => ({
                        ...current,
                        status: 'error',
                        error: error instanceof Error ? error.message : 'Unable to fetch Google profile.'
                    }))
                }
            },
            error_callback: (error) => {
                setAuthState((current) => ({
                    ...current,
                    status: 'error',
                    error: error.error_description || error.message || 'Google OAuth failed.'
                }))
            }
        })

        window.google.accounts.id.initialize({
            client_id: clientId,
            callback: (response) => {
                const decoded = decodeJwt(response.credential)
                idTokenPayloadRef.current = decoded || {}

                setAuthState((current) => ({
                    ...current,
                    status: 'authenticating',
                    error: ''
                }))

                tokenClientRef.current.requestAccessToken()
            },
            ux_mode: 'popup',
            use_fedcm_for_prompt: true
        })

        setGoogleSdkReady(true)
    }, [])

    useEffect(() => {
        if (!googleSdkReady || !googleButtonRef.current || googleButtonRenderedRef.current) {
            return
        }

        window.google.accounts.id.renderButton(googleButtonRef.current, {
            theme: 'filled_blue',
            size: 'large',
            text: 'signin_with',
            shape: 'pill',
            logo_alignment: 'center'
        })

        googleButtonRenderedRef.current = true
    }, [googleSdkReady])

    const handleSignOut = () => {
        if (authState.accessToken && window.google?.accounts?.oauth2?.revoke) {
            window.google.accounts.oauth2.revoke(authState.accessToken, () => { })
        }

        idTokenPayloadRef.current = null
        setAuthState({
            status: 'idle',
            user: null,
            accessToken: null,
            error: ''
        })
    }

    return (
        <div className="page-shell">
            <header className="hero-card">
                <div>
                    <p className="eyebrow">Stealth Finance</p>
                    <h1>Finance operations, tuned for speed and confidence.</h1>
                    <p className="subtitle">
                        A Google Cloud-ready single-page app for real-time finance visibility, anomaly detection,
                        and executive reporting.
                    </p>
                </div>
                <div className="hero-actions">
                    <button className="primary-btn">Launch dashboard</button>
                    <button className="secondary-btn">Export report</button>
                </div>
            </header>

            <section className="metrics-grid">
                {insights.map((item) => (
                    <article key={item.label} className="metric-card">
                        <p>{item.label}</p>
                        <h2>{item.value}</h2>
                        <span className={`delta ${item.tone}`}>{item.delta} vs last month</span>
                    </article>
                ))}
            </section>

            <section className="content-grid">
                <article className="panel panel-large">
                    <div className="panel-heading">
                        <div>
                            <p className="eyebrow">Portfolio pulse</p>
                            <h3>Daily finance signal summary</h3>
                        </div>
                        <span className="badge">Live</span>
                    </div>
                    <div className="sparkline" aria-hidden="true">
                        <span style={{ height: '36%' }} />
                        <span style={{ height: '54%' }} />
                        <span style={{ height: '46%' }} />
                        <span style={{ height: '72%' }} />
                        <span style={{ height: '68%' }} />
                        <span style={{ height: '88%' }} />
                        <span style={{ height: '78%' }} />
                    </div>
                    <p className="supporting-copy">
                        The dashboard highlights healthy liquidity, a lower risk profile, and improving treasury runway.
                        Ideal for finance leaders investigating cash posture in one glance.
                    </p>
                </article>

                <article className="panel">
                    <div className="panel-heading">
                        <div>
                            <p className="eyebrow">Secure access</p>
                            <h3>Google OIDC sign-in</h3>
                        </div>
                    </div>

                    <div className="auth-card">
                        <p className="supporting-copy">
                            Sign in with your Google account to unlock personalized finance insights. The app uses
                            OIDC for identity and calls Google&apos;s userinfo endpoint for your profile data.
                        </p>

                        {authState.error ? (
                            <div className="auth-warning">{authState.error}</div>
                        ) : null}

                        {authState.status === 'authenticating' || authState.status === 'fetching' ? (
                            <div className="status-pill">{authState.status === 'authenticating' ? 'Authenticating with Google…' : 'Fetching your Google profile…'}</div>
                        ) : null}

                        {authState.user ? (
                            <div className="profile-card">
                                {authState.user.picture ? (
                                    <img src={authState.user.picture} alt={authState.user.name || 'Google profile'} className="profile-avatar" />
                                ) : (
                                    <div className="profile-avatar letter-avatar">{authState.user.name?.[0] || authState.user.email?.[0] || 'G'}</div>
                                )}
                                <div>
                                    <strong>{authState.user.name || authState.user.email || 'Google account'}</strong>
                                    <p>{authState.user.email || 'Your email address is unavailable.'}</p>
                                    <span className="badge">OIDC connected</span>
                                </div>
                            </div>
                        ) : null}

                        <div className="google-signin-container" ref={googleButtonRef} />

                        {authState.user ? (
                            <button className="secondary-btn auth-signout" onClick={handleSignOut}>
                                Sign out
                            </button>
                        ) : null}
                    </div>

                    <div className="movement-list">
                        {movements.map((item) => (
                            <div key={item.name} className="movement-item">
                                <div>
                                    <strong>{item.name}</strong>
                                    <p>{item.status}</p>
                                </div>
                                <span>{item.amount}</span>
                            </div>
                        ))}
                    </div>
                </article>
            </section>
        </div>
    )
}

export default App
