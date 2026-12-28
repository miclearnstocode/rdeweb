import { $, CapsuOffice, ConfirmationAlert, Request, SpecialChar, Waiting, CustomModal } from '../lib/lib.js'
import { showPasswordResetModal } from "./../AccountRetrival/Code.js"
import { SplashScreen } from '../component/SplashScreen.js';

const LoginPanel = (prop) => {
    let username
    let password
    let form
    let UserTypeStat = true
    let selType
    let isSubmitting = false
    let rememberMe = false

    const getUserName = (value) => {
        username = value
    }

    const getPassword = (value) => {
        password = value
    }

    const detectUserTypeAndAuthenticate = async (username, password) => {
        const authEndpoints = [
            {
                name: 'ADMIN/CAPSUUSERS',
                endpoint: '/loginAuth',
                checkEndpoint: true,
                body: (user, pass) => new URLSearchParams({
                    auth: 'login',
                    username: user,
                    password: pass,
                    userType: ''
                })
            },
            {
                name: 'RESEARCH_CHAIR',
                endpoint: '/researchChairAuth',
                checkEndpoint: true,
                body: (user, pass) => new URLSearchParams({
                    auth: 'login',
                    username: user,
                    password: pass
                })
            },
            {
                name: 'EXTENSION_CHAIR',
                endpoint: '/extensionChairAuth',
                checkEndpoint: true,
                body: (user, pass) => new URLSearchParams({
                    auth: 'login',
                    username: user,
                    password: pass
                })
            },
            {
                name: 'EVALUATOR',
                endpoint: '/evaluatorReg',
                checkEndpoint: true,
                body: (user, pass) => new URLSearchParams({
                    auth: 'login',
                    username: user,
                    password: pass,
                    userType: 'EVALUATOR'
                })
            },
            {
                name: 'RDEOFFICE',
                endpoint: '/rdeStaff',
                checkEndpoint: true,
                body: (user, pass) => new URLSearchParams({
                    auth: 'login',
                    username: user,
                    password: pass
                })
            },
            {
                name: 'EXTERNAL',
                endpoint: '/externalauth',
                checkEndpoint: true,
                body: (user, pass) => new URLSearchParams({
                    auth: 'login',
                    username: user,
                    password: pass
                })
            }
        ]

        for (const authConfig of authEndpoints) {
            try {
                const formData = authConfig.body(username, password)

                const response = await fetch(authConfig.endpoint, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded',
                    },
                    body: formData
                })

                if (!response.ok) {
                    continue
                }

                const data = await response.json()

                if (data.status === true) {
                    return {
                        success: true,
                        endpoint: authConfig.endpoint,
                        userType: authConfig.name,
                        redirectUrl: data.message,
                        rawResponse: data
                    }
                }
            } catch (error) {
                continue
            }
        }

        return {
            success: false,
            message: 'Invalid username or password. Please check your credentials.'
        }
    }

    return $({
        tag: 'div',
        att: {
            className: 'logInDiv'
        },
        style: {
            width: '100%',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            minHeight: '100vh',
            padding: '20px'
        },
        child: [
            $({
                tag: 'div',
                att: {
                    className: 'col-md-12'
                },
                style: {
                    width: '100%',
                    maxWidth: '440px',
                    margin: '0 auto',
                    backgroundColor: '#ffffff',
                    borderRadius: '20px',
                    padding: '40px 36px',
                    boxShadow: '0 20px 60px rgba(0, 0, 0, 0.08), 0 8px 24px rgba(0, 0, 0, 0.04)'
                },
                child: [
                    // Welcome Section (LEFT ALIGNED)
                    $({
                        tag: 'div',
                        style: {
                            textAlign: 'left',
                            marginBottom: '32px',
                            width: '100%'
                        },
                        child: [
                            $({
                                tag: 'div',
                                style: {
                                    display: 'flex',
                                    alignItems: 'center'
                                },
                                child: [
                                    $({
                                        tag: 'h2',
                                        style: {
                                            color: '#1a2a3a',
                                            fontSize: '24px',
                                            fontWeight: '700',
                                            margin: '0',
                                            fontFamily: 'Inter, Segoe UI, sans-serif',
                                            letterSpacing: '-0.5px',
                                            borderLeft: '4px solid #0d6efd',
                                            borderRadius: '6px', 
                                            paddingLeft: '12px' 
                                        },
                                        text: 'Welcome Back'
                                    }),
                                ]
                            }),
                            $({
                                tag: 'p',
                                style: {
                                    color: '#6c757d',
                                    fontSize: '14px',
                                    marginTop: '0',
                                    marginBottom: '0',
                                    fontFamily: 'Inter, Segoe UI, sans-serif',
                                    fontWeight: '400',
                                    lineHeight: '1.5'
                                },
                                text: 'Researcher, Innovators, Extension Implementer & Evaluators sign in to access your account.'
                            })
                        ]
                    }),
                    // Form
                    $({
                        tag: 'form',
                        att: {
                            method: 'POST',
                            id: 'loginForm'
                        },
                        style: {
                            width: '100%'
                        },
                        event: {
                            type: 'submit',
                            method: async (ev) => {
                                ev.preventDefault()

                                if (isSubmitting) return
                                isSubmitting = true

                                const usernameValue = ev.target.username?.value || ''
                                const passwordValue = ev.target.password?.value || ''

                                if (!usernameValue || !passwordValue) {
                                    alert('Please enter both username and password')
                                    isSubmitting = false
                                    return
                                }

                                const submitBtn = ev.target.querySelector('.submitLog')
                                const originalBtnText = submitBtn?.innerHTML || 'Sign In'
                                if (submitBtn) {
                                    submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Signing in...'
                                    submitBtn.disabled = true
                                }

                                try {
                                    const result = await detectUserTypeAndAuthenticate(usernameValue, passwordValue)

                                    if (result.success) {
                                        window.location.replace(result.redirectUrl)
                                    } else {
                                        alert(result.message || 'Authentication failed. Please check your credentials.')
                                        if (submitBtn) {
                                            submitBtn.innerHTML = originalBtnText
                                            submitBtn.disabled = false
                                        }
                                    }
                                } catch (error) {
                                    console.error('Login error:', error)
                                    alert('An error occurred during login. Please try again.')
                                    if (submitBtn) {
                                        submitBtn.innerHTML = originalBtnText
                                        submitBtn.disabled = false
                                    }
                                } finally {
                                    isSubmitting = false
                                }
                            }
                        },
                        child: [
                            // Google Sign-In Error Banner (if redirected back with ?google=...)
                            (() => {
                                const gErr = new URLSearchParams(window.location.search).get('google')
                                if (!gErr) return null
                                return $({
                                    tag: 'div',
                                    att: { className: 'signup-alert signup-alert-error', role: 'alert' },
                                    style: { marginBottom: '16px', textAlign: 'left' },
                                    child: [
                                        $({ tag: 'i', att: { className: 'fa-solid fa-circle-exclamation' }, style: { fontSize: '16px', marginTop: '2px', flexShrink: '0' } }),
                                        $({
                                            tag: 'span',
                                            text: gErr === 'config'
                                                ? 'Google sign-in is not configured. Add the Google OAuth web client ID and secret to the local .env file, then restart the PHP server.'
                                                : 'Google sign-in did not complete. Use a verified @capsu.edu.ph account and try again.'
                                        })
                                    ]
                                })
                            })(),
                            // Username Field
                            $({
                                tag: 'div',
                                style: {
                                    width: '100%',
                                    marginBottom: '20px'
                                },
                                child: [
                                    $({
                                        tag: 'label',
                                        att: {
                                            for: 'userNid'
                                        },
                                        text: 'Email or Username',
                                        style: {
                                            display: 'block',
                                            color: '#1a2a3a',
                                            fontSize: '13px',
                                            fontWeight: '600',
                                            marginBottom: '6px',
                                            fontFamily: 'Inter, Segoe UI, sans-serif',
                                            textAlign: 'left' // Force left alignment
                                        }
                                    }),
                                    $({
                                        tag: 'div',
                                        style: {
                                            position: 'relative',
                                            width: '100%'
                                        },
                                        child: [
                                            $({
                                                tag: 'input',
                                                att: {
                                                    type: 'text',
                                                    className: 'form-control',
                                                    name: 'username',
                                                    id: 'userNid',
                                                    placeholder: 'Enter your email or username',
                                                    required: true,
                                                    autocomplete: 'username'
                                                },
                                                style: {
                                                    backgroundColor: '#f8f9fa',
                                                    color: '#1a2a3a',
                                                    border: '1.5px solid #e8ecf0',
                                                    borderRadius: '12px',
                                                    height: '48px',
                                                    width: '100%',
                                                    padding: '0 16px',
                                                    fontSize: '14px',
                                                    boxSizing: 'border-box',
                                                    transition: 'all 0.3s ease',
                                                    outline: 'none',
                                                    fontFamily: 'Inter, Segoe UI, sans-serif'
                                                },
                                                event: [
                                                    {
                                                        type: 'focus',
                                                        method: (e) => {
                                                            e.target.style.borderColor = '#0d6efd'
                                                            e.target.style.backgroundColor = '#ffffff'
                                                            e.target.style.boxShadow = '0 0 0 4px rgba(13, 110, 253, 0.08)'
                                                        }
                                                    },
                                                    {
                                                        type: 'blur',
                                                        method: (e) => {
                                                            e.target.style.borderColor = '#e8ecf0'
                                                            e.target.style.backgroundColor = '#f8f9fa'
                                                            e.target.style.boxShadow = 'none'
                                                        }
                                                    }
                                                ]
                                            })
                                        ]
                                    })
                                ]
                            }),
                            // Password Field
                            $({
                                tag: 'div',
                                style: {
                                    width: '100%',
                                    marginBottom: '16px'
                                },
                                child: [
                                    $({
                                        tag: 'label',
                                        att: {
                                            for: 'userPid'
                                        },
                                        text: 'Password',
                                        style: {
                                            display: 'block',
                                            color: '#1a2a3a',
                                            fontSize: '13px',
                                            fontWeight: '600',
                                            marginBottom: '6px',
                                            fontFamily: 'Inter, Segoe UI, sans-serif',
                                            textAlign: 'left' // Force left alignment
                                        }
                                    }),
                                    $({
                                        tag: 'div',
                                        style: {
                                            position: 'relative',
                                            width: '100%'
                                        },
                                        child: [
                                            $({
                                                tag: 'input',
                                                att: {
                                                    type: 'password',
                                                    className: 'form-control password-input',
                                                    name: 'password',
                                                    id: 'userPid',
                                                    placeholder: 'Enter your password',
                                                    required: true,
                                                    autocomplete: 'current-password'
                                                },
                                                style: {
                                                    backgroundColor: '#f8f9fa',
                                                    color: '#1a2a3a',
                                                    border: '1.5px solid #e8ecf0',
                                                    borderRadius: '12px',
                                                    height: '48px',
                                                    width: '100%',
                                                    padding: '0 48px 0 16px',
                                                    fontSize: '14px',
                                                    boxSizing: 'border-box',
                                                    transition: 'all 0.3s ease',
                                                    outline: 'none',
                                                    fontFamily: 'Inter, Segoe UI, sans-serif'
                                                },
                                                event: [
                                                    {
                                                        type: 'focus',
                                                        method: (e) => {
                                                            e.target.style.borderColor = '#0d6efd'
                                                            e.target.style.backgroundColor = '#ffffff'
                                                            e.target.style.boxShadow = '0 0 0 4px rgba(13, 110, 253, 0.08)'
                                                        }
                                                    },
                                                    {
                                                        type: 'blur',
                                                        method: (e) => {
                                                            e.target.style.borderColor = '#e8ecf0'
                                                            e.target.style.backgroundColor = '#f8f9fa'
                                                            e.target.style.boxShadow = 'none'
                                                        }
                                                    }
                                                ]
                                            }),
                                            $({
                                                tag: 'span',
                                                att: {
                                                    className: 'password-toggle',
                                                    id: 'toggle-login-password'
                                                },
                                                style: {
                                                    position: 'absolute',
                                                    right: '12px',
                                                    top: '50%',
                                                    transform: 'translateY(-50%)',
                                                    cursor: 'pointer',
                                                    color: '#adb5bd',
                                                    zIndex: '10',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    width: '32px',
                                                    height: '32px',
                                                    borderRadius: '50%',
                                                    transition: 'all 0.3s ease',
                                                    background: 'transparent'
                                                },
                                                child: [
                                                    $({
                                                        tag: 'i',
                                                        att: {
                                                            className: 'fa-solid fa-eye',
                                                            id: 'login-password-eye-icon'
                                                        },
                                                        style: {
                                                            color: '#adb5bd',
                                                            transition: 'all 0.3s ease',
                                                            pointerEvents: 'none',
                                                            fontSize: '16px'
                                                        }
                                                    })
                                                ],
                                                event: {
                                                    type: 'click',
                                                    method: function (e) {
                                                        e.stopPropagation()
                                                        const input = document.getElementById('userPid')
                                                        const icon = document.getElementById('login-password-eye-icon')

                                                        if (input && icon) {
                                                            if (input.type === 'password') {
                                                                input.type = 'text'
                                                                icon.className = 'fa-solid fa-eye-slash'
                                                                icon.style.color = '#0d6efd'
                                                                this.style.color = '#0d6efd'
                                                            } else {
                                                                input.type = 'password'
                                                                icon.className = 'fa-solid fa-eye'
                                                                icon.style.color = '#adb5bd'
                                                                this.style.color = '#adb5bd'
                                                            }
                                                        }
                                                    }
                                                }
                                            })
                                        ]
                                    })
                                ]
                            }),
                            // Remember Me & Forgot Password
                            $({
                                tag: 'div',
                                style: {
                                    display: 'flex',
                                    justifyContent: 'space-between', // Changed from 'flex-start' to 'space-between'
                                    alignItems: 'center',
                                    marginBottom: '24px',
                                    width: '100%'
                                },
                                child: [
                                    $({
                                        tag: 'div',
                                        style: {
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '8px'
                                        },
                                        child: [
                                            $({
                                                tag: 'input',
                                                att: {
                                                    type: 'checkbox',
                                                    id: 'rememberMe',
                                                    name: 'rememberMe'
                                                },
                                                style: {
                                                    width: '16px',
                                                    height: '16px',
                                                    accentColor: '#0d6efd',
                                                    cursor: 'pointer'
                                                },
                                                event: {
                                                    type: 'change',
                                                    method: (e) => {
                                                        rememberMe = e.target.checked
                                                    }
                                                }
                                            }),
                                            $({
                                                tag: 'label',
                                                att: {
                                                    for: 'rememberMe'
                                                },
                                                text: 'Remember me',
                                                style: {
                                                    color: '#495057',
                                                    fontSize: '13px',
                                                    fontFamily: 'Inter, Segoe UI, sans-serif',
                                                    cursor: 'pointer',
                                                    fontWeight: '400'
                                                }
                                            })
                                        ]
                                    }),
                                    $({
                                        tag: 'a',
                                        style: {
                                            fontFamily: 'Inter, Segoe UI, sans-serif',
                                            color: '#0d6efd',
                                            fontSize: '13px',
                                            fontWeight: '500',
                                            cursor: 'pointer',
                                            textDecoration: 'none',
                                            transition: 'all 0.2s ease',
                                            padding: '4px 8px',
                                            borderRadius: '6px'
                                        },
                                        text: 'Forgot password?',
                                        event: {
                                            type: 'click',
                                            method: (e) => {
                                                e.preventDefault()
                                                showPasswordResetModal()
                                            }
                                        },
                                        mouseenter: (e) => {
                                            e.target.style.color = '#0a58ca'
                                            e.target.style.backgroundColor = '#f0f7ff'
                                        },
                                        mouseleave: (e) => {
                                            e.target.style.color = '#0d6efd'
                                            e.target.style.backgroundColor = 'transparent'
                                        }
                                    })
                                ]
                            }),
                            // Sign In Button
                            $({
                                tag: 'button',
                                att: {
                                    className: 'btn btn-primary submitLog',
                                    type: 'submit'
                                },
                                style: {
                                    width: '100%',
                                    background: '#0d6efd',
                                    border: 'none',
                                    padding: '14px 24px',
                                    fontSize: '15px',
                                    fontWeight: '600',
                                    borderRadius: '12px',
                                    cursor: 'pointer',
                                    color: '#fff',
                                    transition: 'all 0.3s ease',
                                    boxShadow: '0 4px 14px rgba(13, 110, 253, 0.3)',
                                    textAlign: 'center',
                                    fontFamily: 'Inter, Segoe UI, sans-serif'
                                },
                                text: 'Sign In',
                                event: [
                                    {
                                        type: 'mouseenter',
                                        method: (e) => {
                                            e.target.style.transform = 'translateY(-2px)'
                                            e.target.style.boxShadow = '0 6px 20px rgba(13, 110, 253, 0.4)'
                                            e.target.style.background = '#0a58ca'
                                        }
                                    },
                                    {
                                        type: 'mouseleave',
                                        method: (e) => {
                                            e.target.style.transform = 'translateY(0)'
                                            e.target.style.boxShadow = '0 4px 14px rgba(13, 110, 253, 0.3)'
                                            e.target.style.background = '#0d6efd'
                                        }
                                    }
                                ]
                            }),
                            // Divider
                            $({
                                tag: 'div',
                                style: {
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '12px',
                                    margin: '18px 0 14px',
                                    color: '#94a3b8',
                                    fontSize: '12.5px',
                                    fontWeight: '600',
                                    fontFamily: 'Inter, Segoe UI, sans-serif'
                                },
                                child: [
                                    $({ tag: 'span', style: { flex: '1', height: '1px', backgroundColor: '#e2e8f0' } }),
                                    $({ tag: 'span', text: 'OR' }),
                                    $({ tag: 'span', style: { flex: '1', height: '1px', backgroundColor: '#e2e8f0' } })
                                ]
                            }),
                            // Sign in with Google Button
                            $({
                                tag: 'button',
                                att: { type: 'button', id: 'login-google-btn', className: 'signup-google-btn' },
                                html: '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg><span>Sign in with Google</span>',
                                event: {
                                    type: 'click',
                                    method: () => window.location.assign('/auth/google/start?mode=login')
                                }
                            }),
                            // Sign Up Link
                            $({
                                tag: 'div',
                                style: {
                                    textAlign: 'center',
                                    marginTop: '20px',
                                    fontFamily: 'Inter, Segoe UI, sans-serif'
                                },
                                child: [
                                    $({
                                        tag: 'span',
                                        text: "Don't have an account? ",
                                        style: {
                                            color: '#6c757d',
                                            fontSize: '14px'
                                        }
                                    }),
                                    $({
                                        tag: 'a',
                                        text: 'Sign up',
                                        style: {
                                            color: '#0d6efd',
                                            fontSize: '14px',
                                            fontWeight: '600',
                                            textDecoration: 'none',
                                            cursor: 'pointer',
                                            transition: 'all 0.2s ease'
                                        },
                                        event: {
                                            type: 'click',
                                            method: (e) => {
                                                e.preventDefault()
                                                window.location.assign('/account/Signup?')
                                            }
                                        },
                                        mouseenter: (e) => {
                                            e.target.style.color = '#0a58ca'
                                            e.target.style.textDecoration = 'underline'
                                        },
                                        mouseleave: (e) => {
                                            e.target.style.color = '#0d6efd'
                                            e.target.style.textDecoration = 'none'
                                        }
                                    })
                                ]
                            }),
                            // Copyright Footer
                            $({
                                tag: 'div',
                                style: {
                                    textAlign: 'center',
                                    marginTop: '24px',
                                    paddingTop: '16px',
                                    borderTop: '1px solid #e8ecf0',
                                    fontFamily: 'Inter, Segoe UI, sans-serif',
                                    fontSize: '12px',
                                    color: '#adb5bd'
                                },
                                text: '© 2026 Capiz State University. All rights reserved.'
                            })
                        ]
                    })
                ]
            })
        ]
    })
}

const Signup = (prop) => {
    const googleSignIn = () => window.location.assign('/auth/google/start')

    let email
    let center
    let campus
    let username
    let password
    let conPass
    let fullName
    let userRole
    let isSubmitting = false

    const get = {
        email: (value) => { email = value },
        fullName: (value) => { fullName = value },
        center: (value) => { center = value },
        campus: (value) => { campus = value },
        username: (value) => { username = value },
        password: (value) => { password = value },
        conPass: (value) => { conPass = value },
        userRole: (value) => { userRole = value }
    }

    const option = ({ label, placeholder, value }) => {
        const getOpt = (opt) => {
            if (label) opt.innerText = label
            if (placeholder) {
                opt.disabled = true
                opt.selected = true
            }
            if (value) opt.value = value
            opt.style.color = '#2c3e50'
            opt.style.backgroundColor = '#ffffff'
        }
        return $({ tag: 'option', elementHandler: getOpt })
    }

    const campuses = [
        "Roxas City Main", "Pilar", "Pontevedra", "Mambusao", "Burias",
        "Sigma", "Sapian", "Tapaz", "Dumarao", "Dayao"
    ]

    // Modern Select Component (Used in Modal and Main Form)
    const ModernSelect = ({ label, id, options, onchange, icon = 'fa-solid fa-building-columns' }) => {
        return $({
            tag: 'div',
            att: { className: 'signup-field' },
            child: [
                label ? $({
                    tag: 'label',
                    att: { for: id, className: 'signup-label' },
                    text: label
                }) : null,
                $({
                    tag: 'div',
                    att: { className: 'signup-input-wrap' },
                    child: [
                        $({
                            tag: 'span',
                            att: { className: 'signup-input-icon' },
                            child: [$({ tag: 'i', att: { className: icon } })]
                        }),
                        $({
                            tag: 'select',
                            att: { id: id, className: 'signup-select' },
                            event: {
                                type: 'change',
                                method: onchange
                            },
                            child: options
                        })
                    ]
                })
            ]
        })
    }

    // Modern Input with optional label and helper hint
    const ModernInput = ({ type, id, label, placeholder, icon, onInput, required = true, autocomplete = 'off', hint = '' }) => {
        return $({
            tag: 'div',
            att: { className: 'signup-field' },
            child: [
                label ? $({
                    tag: 'label',
                    att: { for: id, className: 'signup-label' },
                    text: label
                }) : null,
                $({
                    tag: 'div',
                    att: { className: 'signup-input-wrap' },
                    child: [
                        icon ? $({
                            tag: 'span',
                            att: { className: 'signup-input-icon' },
                            child: [$({ tag: 'i', att: { className: icon } })]
                        }) : null,
                        $({
                            tag: 'input',
                            att: {
                                type: type,
                                id: id,
                                name: id,
                                className: 'signup-input',
                                placeholder: placeholder,
                                required: required,
                                autocomplete: autocomplete
                            },
                            style: icon ? {} : { paddingLeft: '14px' },
                            elementHandler: (el) => {
                                el.addEventListener('input', (e) => {
                                    if (onInput) onInput(e.target.value)
                                })
                            }
                        })
                    ]
                }),
                hint ? $({
                    tag: 'div',
                    att: { className: 'signup-hint' },
                    text: hint
                }) : null
            ]
        })
    }

    // Modern Password Input without label (just placeholder)
    const ModernPasswordInput = ({ id, placeholder, icon, onInput, required = true }) => {
        let inputElement = null

        return $({
            tag: 'div',
            style: {
                marginBottom: '1.25rem',
                width: '100%'
            },
            child: [
                $({
                    tag: 'div',
                    style: {
                        position: 'relative',
                        width: '100%'
                    },
                    child: [
                        $({
                            tag: 'span',
                            style: {
                                position: 'absolute',
                                left: '12px',
                                top: '50%',
                                transform: 'translateY(-50%)',
                                color: '#6c757d',
                                fontSize: '1rem',
                                zIndex: '2'
                            },
                            child: [
                                $({
                                    tag: 'i',
                                    att: { className: icon }
                                })
                            ]
                        }),
                        $({
                            tag: 'input',
                            att: {
                                type: 'password',
                                id: id,
                                name: id,
                                placeholder: placeholder,
                                required: required,
                                autocomplete: 'new-password'
                            },
                            elementHandler: (el) => {
                                inputElement = el
                                el.addEventListener('input', (e) => {
                                    if (onInput) onInput(e.target.value)
                                })
                            },
                            style: {
                                width: '100%',
                                padding: '12px 45px 12px 40px',
                                backgroundColor: '#ffffff',
                                border: '1px solid #dee2e6',
                                borderRadius: '10px',
                                color: '#2c3e50',
                                fontSize: '0.95rem',
                                outline: 'none',
                                transition: 'all 0.3s ease',
                                boxSizing: 'border-box'
                            },
                            event: {
                                type: 'focus',
                                method: (e) => {
                                    e.target.style.borderColor = '#0d6efd'
                                    e.target.style.boxShadow = '0 0 0 3px rgba(13, 110, 253, 0.1)'
                                }
                            },
                            event: {
                                type: 'blur',
                                method: (e) => {
                                    e.target.style.borderColor = '#dee2e6'
                                    e.target.style.boxShadow = 'none'
                                }
                            }
                        }),
                        $({
                            tag: 'span',
                            style: {
                                position: 'absolute',
                                right: '12px',
                                top: '50%',
                                transform: 'translateY(-50%)',
                                cursor: 'pointer',
                                color: '#adb5bd',
                                zIndex: '10',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                width: '32px',
                                height: '32px',
                                borderRadius: '50%',
                                transition: 'all 0.3s ease'
                            },
                            child: [
                                $({
                                    tag: 'i',
                                    att: { className: 'fa-solid fa-eye' }
                                })
                            ],
                            elementHandler: (el) => {
                                let isVisible = false
                                const icon = el.querySelector('i')

                                el.addEventListener('click', (e) => {
                                    e.stopPropagation()
                                    isVisible = !isVisible
                                    if (inputElement) {
                                        inputElement.type = isVisible ? 'text' : 'password'
                                        if (icon) {
                                            icon.className = isVisible ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye'
                                        }
                                        el.style.color = isVisible ? '#0d6efd' : '#adb5bd'
                                    }
                                })

                                el.addEventListener('mouseenter', () => {
                                    el.style.color = '#0d6efd'
                                    el.style.backgroundColor = 'rgba(13, 110, 253, 0.05)'
                                })

                                el.addEventListener('mouseleave', () => {
                                    el.style.color = isVisible ? '#0d6efd' : '#adb5bd'
                                    el.style.backgroundColor = 'transparent'
                                })
                            }
                        })
                    ]
                })
            ]
        })
    }

    // ------- CREATE ROLE MODAL FUNCTION -------
    const createRoleModal = (onConfirm) => {
        let selectedRole = '';
        let selectedCampus = '';
        let selectedCenter = '';

        // Native CSS Toggle Helper
        const modalAnimateToggle = (element, show) => {
            if (!element) return;
            if (show) {
                element.style.display = 'block';
                requestAnimationFrame(() => {
                    element.style.opacity = '1';
                    element.style.transform = 'translateY(0)';
                    element.style.maxHeight = '200px';
                });
            } else {
                element.style.opacity = '0';
                element.style.transform = 'translateY(-10px)';
                element.style.maxHeight = '0px';
                setTimeout(() => {
                    element.style.display = 'none';
                }, 300);
            }
        };

        // Build the Modal Content
        const modalWrapper = $({
            tag: 'div',
            style: {
                position: 'fixed',
                top: '0', left: '0', width: '100%', height: '100%',
                backgroundColor: 'rgba(0, 0, 0, 0.5)',
                zIndex: '9999',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: '0',
                transition: 'opacity 0.3s ease'
            },
            event: {
                type: 'click',
                method: (e) => { if (e.target === e.currentTarget) e.currentTarget.remove(); }
            }
        });

        const modalCard = $({
            tag: 'div',
            style: {
                backgroundColor: '#ffffff',
                borderRadius: '20px',
                padding: '40px 36px',
                maxWidth: '500px',
                width: '90%',
                boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
                transform: 'scale(0.9)',
                transition: 'transform 0.3s ease',
                display: 'flex',
                flexDirection: 'column'
            },
            child: [
                $({
                    tag: 'h2',
                    text: 'Select Your Role',
                    style: { marginBottom: '20px', color: '#1a2a3a', fontFamily: 'Inter, Segoe UI, sans-serif', textAlign: 'center' }
                }),
                
                // 1. Role Selection
                ModernSelect({
                    label: 'Select Role',
                    id: 'modal-role',
                    options: [
                        option({ label: '-- Select Role --', placeholder: true }),
                        option({ label: 'Research Campus Chair', value: 'research_chair' }),
                        option({ label: 'Research Center or Extension Chair', value: 'research_center_chair' })
                    ],
                    onchange: (e) => {
                        selectedRole = e.target.value;
                        const campusEl = document.getElementById('modal-campus-container');
                        const centerEl = document.getElementById('modal-center-container');
                        const extEl = document.getElementById('modal-extension-container');

                        // Reset Hidden
                        if(campusEl) { campusEl.style.display = 'none'; campusEl.style.opacity = '0'; }
                        if(centerEl) { centerEl.style.display = 'none'; centerEl.style.opacity = '0'; }
                        if(extEl) { extEl.style.display = 'none'; extEl.style.opacity = '0'; }
                        
                        selectedCampus = '';
                        selectedCenter = '';
                        if(document.getElementById('modal-campus')) document.getElementById('modal-campus').value = '';
                        if(document.getElementById('modal-center')) document.getElementById('modal-center').value = '';
                        if(document.getElementById('modal-extension')) document.getElementById('modal-extension').value = '';

                        if (selectedRole === 'research_chair') {
                            modalAnimateToggle(campusEl, true);
                        } else if (selectedRole === 'research_center_chair') {
                            modalAnimateToggle(centerEl, true);
                        }
                    }
                }),

                // 2. Campus (Hidden by default)
                $({
                    tag: 'div',
                    att: { id: 'modal-campus-container' },
                    style: { display: 'none', opacity: '0', transform: 'translateY(-10px)', transition: 'all 0.3s ease', maxHeight: '0', overflow: 'hidden' },
                    child: [
                        ModernSelect({
                            label: 'Select Campus',
                            id: 'modal-campus',
                            options: [option({ label: '-- Select Campus --', placeholder: true }), ...campuses.map(val => option({ label: val, value: val }))],
                            onchange: (e) => { selectedCampus = e.target.value; }
                        })
                    ]
                }),

                // 3. Center (Hidden by default)
                $({
                    tag: 'div',
                    att: { id: 'modal-center-container' },
                    style: { display: 'none', opacity: '0', transform: 'translateY(-10px)', transition: 'all 0.3s ease', maxHeight: '0', overflow: 'hidden' },
                    child: [
                        ModernSelect({
                            label: 'Select Research Center or Extension',
                            id: 'modal-center',
                            options: [option({ label: '-- Select Research Center or Extension --', placeholder: true }), ...CapsuOffice.map(val => {
                                let code = val; const match = val.match(/\(([^)]+)\)/); if(match) code = match[1]; else if(val === "Extension") code = "Extension";
                                return option({ label: val, value: code });
                            })],
                            onchange: (e) => {
                                selectedCenter = e.target.value;
                                const extEl = document.getElementById('modal-extension-container');
                                if(extEl) { extEl.style.display = 'none'; extEl.style.opacity = '0'; }
                                selectedCampus = '';
                                if(document.getElementById('modal-extension')) document.getElementById('modal-extension').value = '';
                                if (selectedCenter === 'Extension') {
                                    modalAnimateToggle(extEl, true);
                                }
                            }
                        })
                    ]
                }),

                // 4. Extension Campus (Hidden by default)
                $({
                    tag: 'div',
                    att: { id: 'modal-extension-container' },
                    style: { display: 'none', opacity: '0', transform: 'translateY(-10px)', transition: 'all 0.3s ease', maxHeight: '0', overflow: 'hidden' },
                    child: [
                        ModernSelect({
                            label: 'Select Extension Campus',
                            id: 'modal-extension',
                            options: [option({ label: '-- Select Campus --', placeholder: true }), ...campuses.map(val => option({ label: val, value: val }))],
                            onchange: (e) => { selectedCampus = e.target.value; }
                        })
                    ]
                }),

                // Action Buttons
                $({
                    tag: 'div',
                    style: { display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '20px' },
                    child: [
                        $({
                            tag: 'button',
                            text: 'Cancel',
                            style: {
                                padding: '10px 20px', borderRadius: '8px', border: '1px solid #e8ecf0', 
                                backgroundColor: '#ffffff', color: '#6c757d', cursor: 'pointer', fontFamily: 'Inter, Segoe UI, sans-serif'
                            },
                            event: {
                                type: 'click',
                                method: () => { modalWrapper.remove(); }
                            }
                        }),
                        $({
                            tag: 'button',
                            text: 'Confirm Role',
                            style: {
                                padding: '10px 20px', borderRadius: '8px', border: 'none',
                                backgroundColor: '#0d6efd', color: '#ffffff', cursor: 'pointer', fontWeight: '600', fontFamily: 'Inter, Segoe UI, sans-serif'
                            },
                            event: {
                                type: 'click',
                                method: () => {
                                    if (!selectedRole) { alert("Please select a role."); return; }
                                    if (selectedRole === 'research_chair' && !selectedCampus) { alert("Please select a Campus."); return; }
                                    if (selectedRole === 'research_center_chair') {
                                        if (!selectedCenter) { alert("Please select a Research Center or Extension."); return; }
                                        if (selectedCenter === 'Extension' && !selectedCampus) { alert("Please select an Extension Campus."); return; }
                                    }
                                    modalWrapper.remove();
                                    onConfirm(selectedRole, selectedCenter, selectedCampus);
                                }
                            }
                        })
                    ]
                })
            ]
        });

        modalWrapper.appendChild(modalCard);
        document.body.appendChild(modalWrapper);

        // Animate In
        setTimeout(() => {
            modalWrapper.style.opacity = '1';
            modalCard.style.transform = 'scale(1)';
        }, 50);
    };

    const buildMobileBrandHeader = () => $({
        tag: 'div',
        att: { className: 'auth-mobile-brand' },
        child: [
            $({ tag: 'img', att: { src: '/client/images/cap.png', alt: 'CAPSU Logo' } }),
            $({
                tag: 'div',
                child: [
                    $({ tag: 'div', att: { className: 'auth-mobile-brand-title' }, text: 'Capiz State University' }),
                    $({ tag: 'div', att: { className: 'auth-mobile-brand-sub' }, text: 'Research, Development & Extension' })
                ]
            })
        ]
    })

    const buildStepper = (activeStep) => $({
        tag: 'div',
        att: { className: 'signup-stepper' },
        child: [
            $({
                tag: 'div',
                att: { className: `signup-step ${activeStep > 1 ? 'is-done' : 'is-active'}` },
                child: [
                    $({
                        tag: 'span',
                        att: { className: 'signup-step-num' },
                        html: activeStep > 1 ? '<i class="fa-solid fa-check"></i>' : '1'
                    }),
                    $({ tag: 'span', text: 'Verify Google' })
                ]
            }),
            $({
                tag: 'div',
                att: { className: `signup-step-line ${activeStep > 1 ? 'is-done' : ''}` }
            }),
            $({
                tag: 'div',
                att: { className: `signup-step ${activeStep === 2 ? 'is-active' : ''}` },
                child: [
                    $({ tag: 'span', att: { className: 'signup-step-num' }, text: '2' }),
                    $({ tag: 'span', text: 'Complete Profile' })
                ]
            })
        ]
    })

    const buildCardFooter = () => $({
        tag: 'div',
        att: { className: 'auth-card-footer' },
        child: [
            $({
                tag: 'div',
                child: [
                    document.createTextNode('Already have an account? '),
                    $({ tag: 'a', att: { href: '/login' }, text: 'Sign in' })
                ]
            }),
            $({
                tag: 'div',
                att: { className: 'auth-copyright' },
                text: '© 2026 Capiz State University. All rights reserved.'
            })
        ]
    })

    const createGoogleSignupView = (cardBody) => {
        let signupFirstName = ''
        let signupLastName = ''
        let signupUsername = ''
        let signupRole = ''
        let signupCampus = ''
        let signupCenter = ''

        const statusBox = $({
            tag: 'div',
            att: { id: 'google-signup-status', role: 'alert', className: 'signup-alert signup-alert-info' },
            style: { display: 'none' }
        })

        const setStatus = (type, message) => {
            if (!message) {
                statusBox.style.display = 'none'
                return
            }
            const iconClass = type === 'error'
                ? 'fa-solid fa-circle-exclamation'
                : type === 'warning'
                    ? 'fa-solid fa-triangle-exclamation'
                    : 'fa-solid fa-circle-info'
            statusBox.className = `signup-alert signup-alert-${type}`
            statusBox.replaceChildren(
                $({ tag: 'i', att: { className: iconClass }, style: { marginTop: '2px', flexShrink: '0' } }),
                $({ tag: 'span', text: message })
            )
            statusBox.style.display = 'flex'
        }

        const accountAvatarEl = $({
            tag: 'div',
            att: { id: 'google-signup-avatar', className: 'signup-google-avatar' },
            text: 'G'
        })
        const accountNameEl = $({
            tag: 'span',
            att: { id: 'google-signup-account-name', className: 'signup-google-name' },
            text: 'Loading Google account…'
        })
        const accountEmailEl = $({
            tag: 'div',
            att: { id: 'google-signup-account-email', className: 'signup-google-email' },
            text: 'Fetching verified @capsu.edu.ph email…'
        })

        const selectedGoogleAccount = $({
            tag: 'div',
            att: { id: 'google-signup-account', className: 'signup-google-card' },
            child: [
                $({
                    tag: 'div',
                    att: { className: 'signup-google-profile' },
                    child: [
                        accountAvatarEl,
                        $({
                            tag: 'div',
                            att: { className: 'signup-google-meta' },
                            child: [
                                $({
                                    tag: 'div',
                                    att: { className: 'signup-google-name-row' },
                                    child: [
                                        accountNameEl,
                                        $({
                                            tag: 'span',
                                            att: { className: 'signup-verified-pill' },
                                            html: '<i class="fa-solid fa-circle-check"></i> Verified'
                                        })
                                    ]
                                }),
                                accountEmailEl
                            ]
                        })
                    ]
                }),
                $({
                    tag: 'a',
                    att: { href: '/auth/google/start', className: 'signup-switch-link' },
                    text: 'Switch account'
                })
            ]
        })

        const campusField = $({
            tag: 'div',
            att: { id: 'google-signup-campus-wrap', className: 'signup-field' },
            style: { display: 'none' },
            child: [ModernSelect({
                label: 'Campus',
                id: 'google-signup-campus',
                icon: 'fa-solid fa-location-dot',
                options: [option({ label: '-- Select Campus --', placeholder: true }), ...campuses.map((name) => option({ label: name, value: name }))],
                onchange: (event) => { signupCampus = event.target.value }
            })]
        })

        const centerField = $({
            tag: 'div',
            att: { id: 'google-signup-center-wrap', className: 'signup-field' },
            style: { display: 'none' },
            child: [ModernSelect({
                label: 'Research Center',
                id: 'google-signup-center',
                icon: 'fa-solid fa-flask',
                options: [option({ label: '-- Select Research Center --', placeholder: true }), ...CapsuOffice.filter((value) => value !== 'Extension').map((value) => {
                    const match = value.match(/\(([^)]+)\)/)
                    return option({ label: value, value: match ? match[1] : value })
                })],
                onchange: (event) => { signupCenter = event.target.value }
            })]
        })

        const firstNameField = ModernInput({
            type: 'text',
            id: 'google-signup-firstname',
            label: 'First Name',
            placeholder: 'First name',
            icon: 'fa-solid fa-user',
            autocomplete: 'given-name',
            onInput: (value) => { signupFirstName = value }
        })
        const lastNameField = ModernInput({
            type: 'text',
            id: 'google-signup-lastname',
            label: 'Last Name',
            placeholder: 'Last name',
            icon: 'fa-solid fa-user',
            autocomplete: 'family-name',
            onInput: (value) => { signupLastName = value }
        })
        const submitBtn = $({
            tag: 'button',
            att: { type: 'submit', id: 'google-signup-submit', className: 'signup-primary-btn' },
            text: 'Create Account'
        })

        const form = $({
            tag: 'form',
            att: { id: 'google-signup-form', autocomplete: 'on' },
            style: { width: '100%' },
            child: [
                selectedGoogleAccount,
                $({
                    tag: 'section',
                    att: { className: 'signup-section' },
                    child: [
                        $({
                            tag: 'div',
                            att: { className: 'signup-section-title' },
                            child: [
                                $({ tag: 'span', att: { className: 'signup-section-heading' }, text: 'Personal Information' }),
                                $({ tag: 'span', att: { className: 'signup-section-badge' }, text: 'From Google' })
                            ]
                        }),
                        $({
                            tag: 'div',
                            att: { className: 'signup-name-grid' },
                            child: [firstNameField, lastNameField]
                        })
                    ]
                }),
                $({
                    tag: 'section',
                    att: { className: 'signup-section' },
                    child: [
                        $({
                            tag: 'div',
                            att: { className: 'signup-section-title' },
                            child: [
                                $({ tag: 'span', att: { className: 'signup-section-heading' }, text: 'RDE Account Details' })
                            ]
                        }),
                        ModernInput({
                            type: 'text',
                            id: 'google-signup-username',
                            label: 'Username',
                            placeholder: 'Choose a username',
                            icon: 'fa-solid fa-at',
                            autocomplete: 'username',
                            hint: '3–40 characters: letters, numbers, dots, underscores, or hyphens.',
                            onInput: (value) => { signupUsername = value }
                        }),
                        ModernSelect({
                            label: 'RDE Role',
                            id: 'google-signup-role',
                            icon: 'fa-solid fa-user-tag',
                            options: [
                                option({ label: '-- Select Role --', placeholder: true }),
                                option({ label: 'Research Campus Chair', value: 'research_chair' }),
                                option({ label: 'Research Center Director', value: 'center_director' }),
                                option({ label: 'Extension Chair', value: 'extension_chair' })
                            ],
                            onchange: (event) => {
                                signupRole = event.target.value
                                campusField.style.display = ['research_chair', 'extension_chair'].includes(signupRole) ? 'block' : 'none'
                                centerField.style.display = signupRole === 'center_director' ? 'block' : 'none'
                                if (signupRole === 'extension_chair') signupCenter = 'Extension'
                                else if (signupRole !== 'center_director') signupCenter = ''
                            }
                        }),
                        campusField,
                        centerField
                    ]
                }),
                statusBox,
                submitBtn
            ],
            event: {
                type: 'submit',
                method: async (event) => {
                    event.preventDefault()
                    if (!signupFirstName.trim() || !signupLastName.trim() || !signupUsername.trim() || !signupRole) {
                        setStatus('error', 'Enter your first name, last name, and username, then choose your RDE role.')
                        return
                    }
                    if (['research_chair', 'extension_chair'].includes(signupRole) && !signupCampus) {
                        setStatus('error', 'Please choose your campus.')
                        return
                    }
                    if (signupRole === 'center_director' && !signupCenter) {
                        setStatus('error', 'Please choose your research center.')
                        return
                    }
                    submitBtn.disabled = true
                    submitBtn.textContent = 'Creating Account…'
                    try {
                        const response = await fetch('/googleSignupComplete', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                            body: new URLSearchParams({
                                googleSignup: 'complete',
                                firstName: signupFirstName.trim(),
                                lastName: signupLastName.trim(),
                                username: signupUsername.trim(),
                                role: signupRole,
                                campus: signupCampus,
                                center: signupCenter
                            })
                        })
                        const result = await response.json()
                        if (!result.status) throw new Error(result.message || 'Account setup failed.')
                        window.location.replace(result.redirect)
                    } catch (error) {
                        setStatus('error', error.message || 'Account setup failed. Please try again.')
                        submitBtn.disabled = false
                        submitBtn.textContent = 'Create Account'
                    }
                }
            }
        })

        cardBody.appendChild(form)

        // Query within `form` directly so references work even before `cardBody` is mounted in `document`.
        const firstNameInput = form.querySelector('#google-signup-firstname')
        const lastNameInput = form.querySelector('#google-signup-lastname')

        setStatus('info', 'Loading your name from Google…')
        fetch('/googleSignupProfile', {
            method: 'POST',
            credentials: 'same-origin',
            cache: 'no-store',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ googleSignup: 'profile' })
        }).then((response) => {
            if (!response.ok) throw new Error('Could not load the Google profile.')
            return response.json()
        }).then((profile) => {
            if (!profile.status) throw new Error(profile.message || 'Google profile is unavailable.')

            const first = (profile.firstName || '').trim()
            const last = (profile.lastName || '').trim()
            const displayName = (profile.fullName || `${first} ${last}`.trim() || 'CAPSU Google Account').trim()

            accountNameEl.textContent = displayName
            accountEmailEl.textContent = profile.email || 'CAPSU Google account verified'

            if (profile.picture) {
                const avatarImg = document.createElement('img')
                avatarImg.src = profile.picture
                avatarImg.alt = displayName
                avatarImg.referrerPolicy = 'no-referrer'
                accountAvatarEl.replaceChildren(avatarImg)
            } else {
                const initials = `${first.charAt(0)}${last.charAt(0)}`.toUpperCase() || displayName.charAt(0).toUpperCase() || 'G'
                accountAvatarEl.textContent = initials
            }

            if (firstNameInput && !firstNameInput.value) {
                firstNameInput.value = first
                signupFirstName = first
            }
            if (lastNameInput && !lastNameInput.value) {
                lastNameInput.value = last
                signupLastName = last
            }
            if (!first || !last) {
                setStatus('warning', 'Google did not provide both name fields. Please fill in any missing name before continuing.')
            } else {
                setStatus(null, '')
            }
        }).catch((error) => {
            accountNameEl.textContent = 'Google session unavailable'
            setStatus('error', error.message || 'Could not load your Google name. Enter your name or restart Google sign-in.')
            console.error('Could not load the Google account name:', error)
        })
    }

    const getContainer = (container) => {
        const params = new URLSearchParams(window.location.search)
        const googleState = params.get('google')
        const isCompleteStep = googleState === 'complete'

        const cardBody = $({ tag: 'div', style: { width: '100%' } })

        const card = $({
            tag: 'div',
            att: { className: 'auth-card' },
            child: [
                buildMobileBrandHeader(),
                buildStepper(isCompleteStep ? 2 : 1),
                $({
                    tag: 'div',
                    att: { className: 'auth-card-header' },
                    child: [
                        $({
                            tag: 'h2',
                            att: { className: 'auth-card-title' },
                            text: isCompleteStep ? 'Complete your profile' : 'Create your RDE account'
                        }),
                        $({
                            tag: 'p',
                            att: { className: 'auth-card-subtitle' },
                            text: isCompleteStep
                                ? 'Confirm your name from Google and select your RDE role to finish.'
                                : 'Sign up with your official @capsu.edu.ph Google account to get started.'
                        })
                    ]
                }),
                cardBody,
                buildCardFooter()
            ]
        })

        container.appendChild(card)

        if (isCompleteStep) {
            createGoogleSignupView(cardBody)
            return
        }

        const infoText = $({
            tag: 'div',
            att: { className: 'signup-alert signup-alert-info' },
            child: [
                $({
                    tag: 'i',
                    att: { className: 'fa-solid fa-shield-halved' },
                    style: { fontSize: '16px', marginTop: '2px', flexShrink: '0' }
                }),
                $({
                    tag: 'span',
                    text: 'Only verified @capsu.edu.ph Google accounts can register. After Google confirms your identity, you will verify your name and choose your RDE role.'
                })
            ]
        })

        const googleError = googleState
            ? $({
                tag: 'div',
                att: { className: 'signup-alert signup-alert-error', role: 'alert' },
                child: [
                    $({
                        tag: 'i',
                        att: { className: 'fa-solid fa-circle-exclamation' },
                        style: { fontSize: '16px', marginTop: '2px', flexShrink: '0' }
                    }),
                    $({
                        tag: 'span',
                        text: googleState === 'config'
                            ? 'Google sign-in is not configured. Add the Google OAuth web client ID and secret to the local .env file, then restart the PHP server.'
                            : 'Google sign-in did not complete. Use a verified @capsu.edu.ph account and try again. If account setup failed, contact the RDE Office.'
                    })
                ]
            })
            : null

        const googleButton = $({
            tag: 'button',
            att: { type: 'button', id: 'signup-google-btn', className: 'signup-google-btn' },
            html: '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg><span>Continue with Google</span>',
            event: { type: 'click', method: googleSignIn }
        })

        cardBody.appendChild(infoText)
        if (googleError) cardBody.appendChild(googleError)
        cardBody.appendChild(googleButton)
    }

    return $({
        tag: 'div',
        att: { className: 'logInDiv signIn' },
        style: {             
            width: '100%', 
            height: '100%', 
            margin: '0 auto',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center' },
        elementHandler: getContainer
    })
}

const logo = () => {
    return $({
        tag: 'div',
        style: {
            display: 'none'
        }
    })
}

export const LoginPage = () => {
    let clsObj

    const getCLS = (cls) => {
        clsObj = cls
        clsObj.style.width = '100%'
        clsObj.style.height = '100%'
        clsObj.style.display = 'flex'
        clsObj.style.justifyContent = 'center'
        clsObj.style.alignItems = 'center'
        
        const currentPath = window.location.pathname;

        // Determine which component to render
        const isLogin = currentPath === '/login';
        const isSignup = currentPath === '/account/Signup';

        if (isLogin || isSignup) {
            clsObj.style.maxWidth = '100%'
            clsObj.style.padding = '0'
            clsObj.style.backgroundColor = '#ffffff'
            
            // Create Split Container
            const splitContainer = $({
                tag: 'div',
                att: { className: 'auth-split' },
                child: [
                    // LEFT PANEL
                    $({
                        tag: 'div',
                        att: { className: 'auth-left-panel' },
                        child: [
                            // Logo & Title Section (Centered perfectly)
                            $({
                                tag: 'div',
                                style: {
                                    textAlign: 'center',
                                    marginBottom: '40px',
                                    zIndex: '2',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    position: 'relative',
                                    width: '100%'
                                },
                                child: [
                                    // Floating Logo
                                    $({
                                        tag: 'div',
                                        style: {
                                            position: 'relative',
                                            width: '100%',
                                            display: 'flex',
                                            justifyContent: 'center',
                                            marginBottom: '-10px'
                                        },
                                        child: [
                                            $({
                                                tag: 'div',
                                                style: {
                                                    position: 'absolute',
                                                    top: '50%',
                                                    left: '50%',
                                                    transform: 'translate(-50%, -50%)',
                                                    width: '120px',
                                                    height: '120px',
                                                    backgroundColor: 'rgba(255, 255, 255, 0.7)',
                                                    borderRadius: '50%',
                                                    zIndex: '1',
                                                    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.05)'
                                                }
                                            }),
                                            $({
                                                tag: 'img',
                                                att: {
                                                    src: '/client/images/cap.png',
                                                    alt: 'CAPSU Logo',
                                                    width: '100',
                                                    height: '100'
                                                },
                                                style: {
                                                    width: '110px',
                                                    height: '110px',
                                                    objectFit: 'contain',
                                                    position: 'relative',
                                                    zIndex: '2'
                                                }
                                            })
                                        ]
                                    }),
                                    // CAPSU Title
                                    $({
                                        tag: 'h2',
                                        text: 'CAPSU',
                                        style: {
                                            color: '#1a2a3a',
                                            fontSize: '28px',
                                            fontWeight: '700',
                                            marginTop: '50px',
                                            marginBottom: '0',
                                            fontFamily: 'Inter, Segoe UI, sans-serif'
                                        }
                                    }),
                                    // Full University Name
                                    $({
                                        tag: 'h1',
                                        text: 'Capiz State University',
                                        style: {
                                            color: '#1a2a3a',
                                            fontSize: '32px',
                                            fontWeight: '700',
                                            marginTop: '0',
                                            fontFamily: 'Inter, Segoe UI, sans-serif'
                                        }
                                    }),
                                    // Tagline
                                    $({
                                        tag: 'p',
                                        text: 'Public · Intellectual · Creative · Innovative',
                                        style: {
                                            color: '#495057',
                                            fontSize: '14px',
                                            marginTop: '4px',
                                            marginBottom: '10px',
                                            fontFamily: 'Inter, Segoe UI, sans-serif'
                                        }
                                    })
                                ]
                            }),
                            // Conference Room Image Box (Better spacing and alignment)
                            $({
                                tag: 'div',
                                style: {
                                    width: '100%',
                                    maxWidth: '420px',
                                    height: '240px',
                                    borderRadius: '16px',
                                    overflow: 'hidden',
                                    boxShadow: '0 15px 35px rgba(0,0,0,0.12)',
                                    position: 'relative',
                                    zIndex: '2',
                                    backgroundImage: 'url("/client/images/gerry.png")',
                                    backgroundSize: 'cover',
                                    backgroundPosition: 'center',
                                    display: 'flex',
                                    alignItems: 'flex-end',
                                    padding: '0'
                                },
                                child: [
                                    // Dark gradient overlay for better text readability
                                    $({
                                        tag: 'div',
                                        style: {
                                            position: 'absolute',
                                            bottom: '0',
                                            left: '0',
                                            width: '100%',
                                            padding: '24px 28px',
                                            background: 'linear-gradient(to top, rgba(0,0,0,0.75), transparent)',
                                            color: '#ffffff'
                                        },
                                        child: [
                                            $({
                                                tag: 'h3',
                                                text: 'Research',
                                                style: { margin: '0', fontSize: '26px', fontWeight: '700', letterSpacing: '-0.5px' }
                                            }),
                                            $({
                                                tag: 'h3',
                                                text: 'Development &',
                                                style: { margin: '0', fontSize: '26px', fontWeight: '700', letterSpacing: '-0.5px' }
                                            }),
                                            $({
                                                tag: 'h3',
                                                text: 'Extension',
                                                style: { margin: '0', fontSize: '26px', fontWeight: '700', letterSpacing: '-0.5px' }
                                            })
                                        ]
                                    })
                                ]
                            })
                        ]
                    }),
                    // RIGHT PANEL
                    $({
                        tag: 'div',
                        att: { className: 'auth-right-panel' },
                        child: [
                            isLogin ? LoginPanel() : Signup()
                        ]
                    })
                ]
            });
            
            clsObj.appendChild(splitContainer);
        }
    }

    // --- START: SPLASH SCREEN LOGIC ---
    const currentPath = window.location.href.replace(window.location.origin, '');
    const isLogin = window.location.pathname === '/login';

    if (isLogin) {
        const splash = SplashScreen();
        document.body.appendChild(splash);
    }
    // --- END: SPLASH SCREEN LOGIC ---

    return $({
        tag: 'div',
        att: { className: 'LoginPageWrapper' },
        style: {
            width: '100%',
            minHeight: '100vh',
            margin: '0',
            padding: '0'
        },
        child: [
            $({
                tag: 'div',
                elementHandler: getCLS,
                att: { className: "clogOrSig" }
            })
        ]
    })
}
