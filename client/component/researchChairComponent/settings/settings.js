import { $, ConfirmationAlert, Waiting, SpecialChar, CustomModal, AlertModal } from '../../../lib/lib.js'

const userInfo = () => {
    const left = () => {
        const wrapperDiv = $({
            tag: 'section',
            att: { className: 'chair-settings-card' },
            child: [$({ tag: 'h2', text: 'Profile' })]
        })

        const fields = {
            fullName: $({ tag: 'p', text: 'Loading?' }),
            designation: $({ tag: 'p', text: 'Loading?' }),
            email: $({ tag: 'p', text: 'Loading?' })
        }

        // Function to refresh the data display
        const refreshData = async () => {
            try {
                const form = new FormData()
                form.append('getResearchChairSettings', 'true')
                const response = await fetch('/researchChairSettings', {
                    method: 'POST',
                    body: form
                })
                const data = await response.json()
                
                if (!response.ok || !data.status) {
                    throw new Error('Profile unavailable')
                }

                for (const [key, value] of Object.entries(fields)) {
                    value.textContent = data.data?.[key] || 'Not set'
                }
            } catch {
                for (const value of Object.values(fields)) {
                    value.textContent = 'Unavailable'
                }
            }
        }

        const showEditNameModal = () => {
            let currentData = ''
            const modalContent = $({
                tag: 'div',
                style: { padding: '10px 0' },
                child: [
                    $({
                        tag: 'div',
                        style: { marginBottom: '20px' },
                        child: [
                            $({
                                tag: 'label',
                                text: 'Full Name',
                                style: { display: 'block', color: '#1a2a3a', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }
                            }),
                            $({
                                tag: 'input',
                                att: { 
                                    type: 'text', 
                                    placeholder: 'Enter full name',
                                    className: 'chair-settings-input'
                                },
                                style: {
                                    width: '100%',
                                    padding: '12px 14px',
                                    backgroundColor: '#f8fafc',
                                    border: '1px solid #e8ecf0',
                                    borderRadius: '10px',
                                    color: '#1a2a3a',
                                    fontSize: '14px',
                                    outline: 'none',
                                    transition: 'all 0.2s ease'
                                },
                                event: {
                                    type: 'focus',
                                    method: (e) => {
                                        e.currentTarget.style.borderColor = '#1976D2';
                                        e.currentTarget.style.backgroundColor = '#ffffff';
                                    },
                                    type2: 'blur',
                                    method2: (e) => {
                                        e.currentTarget.style.borderColor = '#e8ecf0';
                                        e.currentTarget.style.backgroundColor = '#f8fafc';
                                    },
                                    type3: 'input',
                                    method3: (el) => { currentData = el.target.value }
                                }
                            })
                        ]
                    })
                ]
            })
            
            const footer = ({ closeModal }) => {
                return $({
                    tag: 'div',
                    style: { display: 'flex', gap: '12px', justifyContent: 'flex-end' },
                    child: [
                        $({
                            tag: 'button',
                            text: 'Cancel',
                            style: {
                                padding: '10px 24px',
                                backgroundColor: '#f8fafc',
                                border: '1px solid #e8ecf0',
                                borderRadius: '10px',
                                color: '#475569',
                                cursor: 'pointer',
                                fontSize: '14px',
                                fontWeight: '500',
                                transition: 'all 0.2s ease'
                            },
                            event: { 
                                type: 'click', 
                                method: () => closeModal(),
                                type2: 'mouseenter',
                                method2: (e) => {
                                    e.currentTarget.style.backgroundColor = '#f1f5f9';
                                    e.currentTarget.style.borderColor = '#cbd5e1';
                                },
                                type3: 'mouseleave',
                                method3: (e) => {
                                    e.currentTarget.style.backgroundColor = '#f8fafc';
                                    e.currentTarget.style.borderColor = '#e8ecf0';
                                }
                            }
                        }),
                        $({
                            tag: 'button',
                            text: 'Save',
                            style: {
                                padding: '10px 24px',
                                backgroundColor: '#1976D2',
                                border: 'none',
                                borderRadius: '10px',
                                color: '#ffffff',
                                cursor: 'pointer',
                                fontSize: '14px',
                                fontWeight: '500',
                                transition: 'all 0.2s ease'
                            },
                            event: {
                                type: 'click',
                                method: async () => {
                                    if (!currentData) {
                                        AlertModal({ title: 'Error', message: 'Please enter a name' })
                                        return
                                    }
                                    closeModal()
                                    let loading = Waiting()
                                    document.body.appendChild(loading)
                                    const form = new FormData()
                                    form.append('changeResearchChairName', 'true')
                                    form.append('data', currentData)
                                    try {
                                        const response = await fetch('/researchChairSettings', {
                                            method: 'POST',
                                            body: form
                                        })
                                        const result = await response.json()
                                        loading.remove()
                                        document.body.appendChild(ConfirmationAlert(result.message, () => {
                                            refreshData()
                                        }))
                                    } catch (error) {
                                        loading.remove()
                                        document.body.appendChild(ConfirmationAlert('Error: ' + error.message))
                                    }
                                },
                                type2: 'mouseenter',
                                method2: (e) => {
                                    e.currentTarget.style.backgroundColor = '#1565C0';
                                    e.currentTarget.style.transform = 'translateY(-1px)';
                                },
                                type3: 'mouseleave',
                                method3: (e) => {
                                    e.currentTarget.style.backgroundColor = '#1976D2';
                                    e.currentTarget.style.transform = 'translateY(0)';
                                }
                            }
                        })
                    ]
                })
            }
            
            CustomModal({
                title: 'Edit Full Name',
                content: modalContent,
                footer: footer,
                size: 'small'
            })
        }

        const showEditDesignationModal = () => {
            let currentData = ''
            const modalContent = $({
                tag: 'div',
                style: { padding: '10px 0' },
                child: [
                    $({
                        tag: 'div',
                        style: { marginBottom: '20px' },
                        child: [
                            $({
                                tag: 'label',
                                text: 'Designation',
                                style: { display: 'block', color: '#1a2a3a', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }
                            }),
                            $({
                                tag: 'input',
                                att: { 
                                    type: 'text', 
                                    placeholder: 'Enter designation',
                                    className: 'chair-settings-input'
                                },
                                style: {
                                    width: '100%',
                                    padding: '12px 14px',
                                    backgroundColor: '#f8fafc',
                                    border: '1px solid #e8ecf0',
                                    borderRadius: '10px',
                                    color: '#1a2a3a',
                                    fontSize: '14px',
                                    outline: 'none',
                                    transition: 'all 0.2s ease'
                                },
                                event: {
                                    type: 'focus',
                                    method: (e) => {
                                        e.currentTarget.style.borderColor = '#1976D2';
                                        e.currentTarget.style.backgroundColor = '#ffffff';
                                    },
                                    type2: 'blur',
                                    method2: (e) => {
                                        e.currentTarget.style.borderColor = '#e8ecf0';
                                        e.currentTarget.style.backgroundColor = '#f8fafc';
                                    },
                                    type3: 'input',
                                    method3: (el) => { currentData = el.target.value }
                                }
                            })
                        ]
                    })
                ]
            })
            
            const footer = ({ closeModal }) => {
                return $({
                    tag: 'div',
                    style: { display: 'flex', gap: '12px', justifyContent: 'flex-end' },
                    child: [
                        $({
                            tag: 'button',
                            text: 'Cancel',
                            style: {
                                padding: '10px 24px',
                                backgroundColor: '#f8fafc',
                                border: '1px solid #e8ecf0',
                                borderRadius: '10px',
                                color: '#475569',
                                cursor: 'pointer',
                                fontSize: '14px',
                                fontWeight: '500',
                                transition: 'all 0.2s ease'
                            },
                            event: { 
                                type: 'click', 
                                method: () => closeModal(),
                                type2: 'mouseenter',
                                method2: (e) => {
                                    e.currentTarget.style.backgroundColor = '#f1f5f9';
                                    e.currentTarget.style.borderColor = '#cbd5e1';
                                },
                                type3: 'mouseleave',
                                method3: (e) => {
                                    e.currentTarget.style.backgroundColor = '#f8fafc';
                                    e.currentTarget.style.borderColor = '#e8ecf0';
                                }
                            }
                        }),
                        $({
                            tag: 'button',
                            text: 'Save',
                            style: {
                                padding: '10px 24px',
                                backgroundColor: '#1976D2',
                                border: 'none',
                                borderRadius: '10px',
                                color: '#ffffff',
                                cursor: 'pointer',
                                fontSize: '14px',
                                fontWeight: '500',
                                transition: 'all 0.2s ease'
                            },
                            event: {
                                type: 'click',
                                method: async () => {
                                    if (!currentData) {
                                        AlertModal({ title: 'Error', message: 'Please enter a designation' })
                                        return
                                    }
                                    closeModal()
                                    let loading = Waiting()
                                    document.body.appendChild(loading)
                                    const form = new FormData()
                                    form.append('changeResearchChairDesignation', 'true')
                                    form.append('data', currentData)
                                    try {
                                        const response = await fetch('/researchChairSettings', {
                                            method: 'POST',
                                            body: form
                                        })
                                        const result = await response.json()
                                        loading.remove()
                                        document.body.appendChild(ConfirmationAlert(result.message, () => {
                                            refreshData()
                                        }))
                                    } catch (error) {
                                        loading.remove()
                                        document.body.appendChild(ConfirmationAlert('Error: ' + error.message))
                                    }
                                },
                                type2: 'mouseenter',
                                method2: (e) => {
                                    e.currentTarget.style.backgroundColor = '#1565C0';
                                    e.currentTarget.style.transform = 'translateY(-1px)';
                                },
                                type3: 'mouseleave',
                                method3: (e) => {
                                    e.currentTarget.style.backgroundColor = '#1976D2';
                                    e.currentTarget.style.transform = 'translateY(0)';
                                }
                            }
                        })
                    ]
                })
            }
            
            CustomModal({
                title: 'Edit Designation',
                content: modalContent,
                footer: footer,
                size: 'small'
            })
        }

        const showEditEmailModal = () => {
            let currentData = ''
            const modalContent = $({
                tag: 'div',
                style: { padding: '10px 0' },
                child: [
                    $({
                        tag: 'div',
                        style: { marginBottom: '20px' },
                        child: [
                            $({
                                tag: 'label',
                                text: 'Email Address',
                                style: { display: 'block', color: '#1a2a3a', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }
                            }),
                            $({
                                tag: 'input',
                                att: { 
                                    type: 'email', 
                                    placeholder: 'Enter email address',
                                    className: 'chair-settings-input'
                                },
                                style: {
                                    width: '100%',
                                    padding: '12px 14px',
                                    backgroundColor: '#f8fafc',
                                    border: '1px solid #e8ecf0',
                                    borderRadius: '10px',
                                    color: '#1a2a3a',
                                    fontSize: '14px',
                                    outline: 'none',
                                    transition: 'all 0.2s ease'
                                },
                                event: {
                                    type: 'focus',
                                    method: (e) => {
                                        e.currentTarget.style.borderColor = '#1976D2';
                                        e.currentTarget.style.backgroundColor = '#ffffff';
                                    },
                                    type2: 'blur',
                                    method2: (e) => {
                                        e.currentTarget.style.borderColor = '#e8ecf0';
                                        e.currentTarget.style.backgroundColor = '#f8fafc';
                                    },
                                    type3: 'input',
                                    method3: (el) => { currentData = el.target.value }
                                }
                            })
                        ]
                    })
                ]
            })
            
            const footer = ({ closeModal }) => {
                return $({
                    tag: 'div',
                    style: { display: 'flex', gap: '12px', justifyContent: 'flex-end' },
                    child: [
                        $({
                            tag: 'button',
                            text: 'Cancel',
                            style: {
                                padding: '10px 24px',
                                backgroundColor: '#f8fafc',
                                border: '1px solid #e8ecf0',
                                borderRadius: '10px',
                                color: '#475569',
                                cursor: 'pointer',
                                fontSize: '14px',
                                fontWeight: '500',
                                transition: 'all 0.2s ease'
                            },
                            event: { 
                                type: 'click', 
                                method: () => closeModal(),
                                type2: 'mouseenter',
                                method2: (e) => {
                                    e.currentTarget.style.backgroundColor = '#f1f5f9';
                                    e.currentTarget.style.borderColor = '#cbd5e1';
                                },
                                type3: 'mouseleave',
                                method3: (e) => {
                                    e.currentTarget.style.backgroundColor = '#f8fafc';
                                    e.currentTarget.style.borderColor = '#e8ecf0';
                                }
                            }
                        }),
                        $({
                            tag: 'button',
                            text: 'Save',
                            style: {
                                padding: '10px 24px',
                                backgroundColor: '#1976D2',
                                border: 'none',
                                borderRadius: '10px',
                                color: '#ffffff',
                                cursor: 'pointer',
                                fontSize: '14px',
                                fontWeight: '500',
                                transition: 'all 0.2s ease'
                            },
                            event: {
                                type: 'click',
                                method: async () => {
                                    if (!currentData) {
                                        AlertModal({ title: 'Error', message: 'Please enter an email address' })
                                        return
                                    }
                                    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
                                    if (!emailRegex.test(currentData)) {
                                        AlertModal({ title: 'Error', message: 'Please enter a valid email address' })
                                        return
                                    }
                                    closeModal()
                                    let loading = Waiting()
                                    document.body.appendChild(loading)
                                    const form = new FormData()
                                    form.append('changeResearchChairEmail', 'true')
                                    form.append('data', currentData)
                                    try {
                                        const response = await fetch('/researchChairSettings', {
                                            method: 'POST',
                                            body: form
                                        })
                                        const result = await response.json()
                                        loading.remove()
                                        document.body.appendChild(ConfirmationAlert(result.message, () => {
                                            refreshData()
                                        }))
                                    } catch (error) {
                                        loading.remove()
                                        document.body.appendChild(ConfirmationAlert('Error: ' + error.message))
                                    }
                                },
                                type2: 'mouseenter',
                                method2: (e) => {
                                    e.currentTarget.style.backgroundColor = '#1565C0';
                                    e.currentTarget.style.transform = 'translateY(-1px)';
                                },
                                type3: 'mouseleave',
                                method3: (e) => {
                                    e.currentTarget.style.backgroundColor = '#1976D2';
                                    e.currentTarget.style.transform = 'translateY(0)';
                                }
                            }
                        })
                    ]
                })
            }
            
            CustomModal({
                title: 'Edit Email Address',
                content: modalContent,
                footer: footer,
                size: 'small'
            })
        }
        
        wrapperDiv.append(
            SettingRow('Full name', fields.fullName, showEditNameModal),
            SettingRow('Designation', fields.designation, showEditDesignationModal),
            SettingRow('Email address', fields.email, showEditEmailModal)
        )
        refreshData()
        return wrapperDiv
    }

    const right = () => {
        const username = $({ tag: 'p', text: 'Loading?' })

        const loadUsername = async () => {
            try {
                const form = new FormData()
                form.append('getResearchChairSettings', 'true')
                const response = await fetch('/researchChairSettings', { method: 'POST', body: form })
                const data = await response.json()
                if (!response.ok || !data.status) {
                    throw new Error('Username unavailable')
                }
                username.textContent = data.data?.username || 'Not set'
            } catch {
                username.textContent = 'Unavailable'
            }
        }

        const Container = () => {
            // Edit Username Modal
            const showEditUsernameModal = () => {
                let newUsername = ''
                let password = ''
                
                const modalContent = $({
                    tag: 'div',
                    style: { padding: '10px 0' },
                    child: [
                        $({
                            tag: 'div',
                            style: { marginBottom: '20px' },
                            child: [
                                $({
                                    tag: 'label',
                                    text: 'New Username',
                                    style: { display: 'block', color: '#1a2a3a', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }
                                }),
                                $({
                                    tag: 'input',
                                    att: { 
                                        type: 'text', 
                                        placeholder: 'Enter new username',
                                        maxLength: '20'
                                    },
                                    style: {
                                        width: '100%',
                                        padding: '12px 14px',
                                        backgroundColor: '#f8fafc',
                                        border: '1px solid #e8ecf0',
                                        borderRadius: '10px',
                                        color: '#1a2a3a',
                                        fontSize: '14px',
                                        outline: 'none',
                                        transition: 'all 0.2s ease'
                                    },
                                    event: {
                                        type: 'focus',
                                        method: (e) => {
                                            e.currentTarget.style.borderColor = '#1976D2';
                                            e.currentTarget.style.backgroundColor = '#ffffff';
                                        },
                                        type2: 'blur',
                                        method2: (e) => {
                                            e.currentTarget.style.borderColor = '#e8ecf0';
                                            e.currentTarget.style.backgroundColor = '#f8fafc';
                                        },
                                        type3: 'input',
                                        method3: (el) => { newUsername = el.target.value }
                                    },
                                    elementHandler: SpecialChar
                                })
                            ]
                        }),
                        $({
                            tag: 'div',
                            style: { marginBottom: '10px' },
                            child: [
                                $({
                                    tag: 'label',
                                    text: 'Password',
                                    style: { display: 'block', color: '#1a2a3a', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }
                                }),
                                $({
                                    tag: 'input',
                                    att: { 
                                        type: 'password', 
                                        placeholder: 'Enter your password to confirm',
                                        maxLength: '20'
                                    },
                                    style: {
                                        width: '100%',
                                        padding: '12px 14px',
                                        backgroundColor: '#f8fafc',
                                        border: '1px solid #e8ecf0',
                                        borderRadius: '10px',
                                        color: '#1a2a3a',
                                        fontSize: '14px',
                                        outline: 'none',
                                        transition: 'all 0.2s ease'
                                    },
                                    event: {
                                        type: 'focus',
                                        method: (e) => {
                                            e.currentTarget.style.borderColor = '#1976D2';
                                            e.currentTarget.style.backgroundColor = '#ffffff';
                                        },
                                        type2: 'blur',
                                        method2: (e) => {
                                            e.currentTarget.style.borderColor = '#e8ecf0';
                                            e.currentTarget.style.backgroundColor = '#f8fafc';
                                        },
                                        type3: 'input',
                                        method3: (el) => { password = el.target.value }
                                    }
                                })
                            ]
                        })
                    ]
                })
                
                const footer = ({ closeModal }) => {
                    return $({
                        tag: 'div',
                        style: { display: 'flex', gap: '12px', justifyContent: 'flex-end' },
                        child: [
                            $({
                                tag: 'button',
                                text: 'Cancel',
                                style: {
                                    padding: '10px 24px',
                                    backgroundColor: '#f8fafc',
                                    border: '1px solid #e8ecf0',
                                    borderRadius: '10px',
                                    color: '#475569',
                                    cursor: 'pointer',
                                    fontSize: '14px',
                                    fontWeight: '500',
                                    transition: 'all 0.2s ease'
                                },
                                event: { 
                                    type: 'click', 
                                    method: () => closeModal(),
                                    type2: 'mouseenter',
                                    method2: (e) => {
                                        e.currentTarget.style.backgroundColor = '#f1f5f9';
                                        e.currentTarget.style.borderColor = '#cbd5e1';
                                    },
                                    type3: 'mouseleave',
                                    method3: (e) => {
                                        e.currentTarget.style.backgroundColor = '#f8fafc';
                                        e.currentTarget.style.borderColor = '#e8ecf0';
                                    }
                                }
                            }),
                            $({
                                tag: 'button',
                                text: 'Update Username',
                                style: {
                                    padding: '10px 24px',
                                    backgroundColor: '#1976D2',
                                    border: 'none',
                                    borderRadius: '10px',
                                    color: '#ffffff',
                                    cursor: 'pointer',
                                    fontSize: '14px',
                                    fontWeight: '500',
                                    transition: 'all 0.2s ease'
                                },
                                event: {
                                    type: 'click',
                                    method: async () => {
                                        if (!newUsername) {
                                            AlertModal({ title: 'Error', message: 'Please enter a new username' })
                                            return
                                        }
                                        if (!password) {
                                            AlertModal({ title: 'Error', message: 'Please enter your password' })
                                            return
                                        }
                                        closeModal()
                                        let loading = Waiting()
                                        document.body.appendChild(loading)
                                        const form = new FormData()
                                        form.append('editResearchChairUserName', 'true')
                                        form.append('userNameUpdate', newUsername)
                                        form.append('password', password)
                                        try {
                                            const response = await fetch('/researchChairSettings', {
                                                method: 'POST',
                                                body: form
                                            })
                                            const result = await response.json()
                                            loading.remove()
                                            document.body.appendChild(ConfirmationAlert(result.message, () => {
                                                window.location.reload()
                                            }))
                                        } catch (error) {
                                            loading.remove()
                                            document.body.appendChild(ConfirmationAlert('Error: ' + error.message))
                                        }
                                    },
                                    type2: 'mouseenter',
                                    method2: (e) => {
                                        e.currentTarget.style.backgroundColor = '#1565C0';
                                        e.currentTarget.style.transform = 'translateY(-1px)';
                                    },
                                    type3: 'mouseleave',
                                    method3: (e) => {
                                        e.currentTarget.style.backgroundColor = '#1976D2';
                                        e.currentTarget.style.transform = 'translateY(0)';
                                    }
                                }
                            })
                        ]
                    })
                }
                
                CustomModal({
                    title: 'Change Username',
                    content: modalContent,
                    footer: footer,
                    size: 'small'
                })
            }
            
            // Edit Password Modal
            const showEditPasswordModal = () => {
                let oldPass = ''
                let newPass = ''
                let confirmPass = ''
                
                const modalContent = $({
                    tag: 'div',
                    style: { padding: '10px 0' },
                    child: [
                        $({
                            tag: 'div',
                            style: { marginBottom: '20px' },
                            child: [
                                $({
                                    tag: 'label',
                                    text: 'Current Password',
                                    style: { display: 'block', color: '#1a2a3a', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }
                                }),
                                $({
                                    tag: 'input',
                                    att: { type: 'password', placeholder: 'Enter current password' },
                                    style: {
                                        width: '100%',
                                        padding: '12px 14px',
                                        backgroundColor: '#f8fafc',
                                        border: '1px solid #e8ecf0',
                                        borderRadius: '10px',
                                        color: '#1a2a3a',
                                        fontSize: '14px',
                                        outline: 'none',
                                        transition: 'all 0.2s ease'
                                    },
                                    event: { 
                                        type: 'focus',
                                        method: (e) => {
                                            e.currentTarget.style.borderColor = '#1976D2';
                                            e.currentTarget.style.backgroundColor = '#ffffff';
                                        },
                                        type2: 'blur',
                                        method2: (e) => {
                                            e.currentTarget.style.borderColor = '#e8ecf0';
                                            e.currentTarget.style.backgroundColor = '#f8fafc';
                                        },
                                        type3: 'input',
                                        method3: (el) => { oldPass = el.target.value }
                                    }
                                })
                            ]
                        }),
                        $({
                            tag: 'div',
                            style: { marginBottom: '20px' },
                            child: [
                                $({
                                    tag: 'label',
                                    text: 'New Password',
                                    style: { display: 'block', color: '#1a2a3a', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }
                                }),
                                $({
                                    tag: 'input',
                                    att: { type: 'password', placeholder: 'Enter new password (min. 8 characters)', maxLength: '20' },
                                    style: {
                                        width: '100%',
                                        padding: '12px 14px',
                                        backgroundColor: '#f8fafc',
                                        border: '1px solid #e8ecf0',
                                        borderRadius: '10px',
                                        color: '#1a2a3a',
                                        fontSize: '14px',
                                        outline: 'none',
                                        transition: 'all 0.2s ease'
                                    },
                                    event: {
                                        type: 'focus',
                                        method: (e) => {
                                            e.currentTarget.style.borderColor = '#1976D2';
                                            e.currentTarget.style.backgroundColor = '#ffffff';
                                        },
                                        type2: 'blur',
                                        method2: (e) => {
                                            e.currentTarget.style.borderColor = '#e8ecf0';
                                            e.currentTarget.style.backgroundColor = '#f8fafc';
                                        },
                                        type3: 'input',
                                        method3: (el) => { newPass = el.target.value }
                                    }
                                })
                            ]
                        }),
                        $({
                            tag: 'div',
                            style: { marginBottom: '10px' },
                            child: [
                                $({
                                    tag: 'label',
                                    text: 'Confirm New Password',
                                    style: { display: 'block', color: '#1a2a3a', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }
                                }),
                                $({
                                    tag: 'input',
                                    att: { type: 'password', placeholder: 'Confirm new password' },
                                    style: {
                                        width: '100%',
                                        padding: '12px 14px',
                                        backgroundColor: '#f8fafc',
                                        border: '1px solid #e8ecf0',
                                        borderRadius: '10px',
                                        color: '#1a2a3a',
                                        fontSize: '14px',
                                        outline: 'none',
                                        transition: 'all 0.2s ease'
                                    },
                                    event: {
                                        type: 'focus',
                                        method: (e) => {
                                            e.currentTarget.style.borderColor = '#1976D2';
                                            e.currentTarget.style.backgroundColor = '#ffffff';
                                        },
                                        type2: 'blur',
                                        method2: (e) => {
                                            e.currentTarget.style.borderColor = '#e8ecf0';
                                            e.currentTarget.style.backgroundColor = '#f8fafc';
                                        },
                                        type3: 'input',
                                        method3: (el) => { confirmPass = el.target.value }
                                    }
                                })
                            ]
                        })
                    ]
                })
                
                const footer = ({ closeModal }) => {
                    return $({
                        tag: 'div',
                        style: { display: 'flex', gap: '12px', justifyContent: 'flex-end' },
                        child: [
                            $({
                                tag: 'button',
                                text: 'Cancel',
                                style: {
                                    padding: '10px 24px',
                                    backgroundColor: '#f8fafc',
                                    border: '1px solid #e8ecf0',
                                    borderRadius: '10px',
                                    color: '#475569',
                                    cursor: 'pointer',
                                    fontSize: '14px',
                                    fontWeight: '500',
                                    transition: 'all 0.2s ease'
                                },
                                event: { 
                                    type: 'click', 
                                    method: () => closeModal(),
                                    type2: 'mouseenter',
                                    method2: (e) => {
                                        e.currentTarget.style.backgroundColor = '#f1f5f9';
                                        e.currentTarget.style.borderColor = '#cbd5e1';
                                    },
                                    type3: 'mouseleave',
                                    method3: (e) => {
                                        e.currentTarget.style.backgroundColor = '#f8fafc';
                                        e.currentTarget.style.borderColor = '#e8ecf0';
                                    }
                                }
                            }),
                            $({
                                tag: 'button',
                                text: 'Update Password',
                                style: {
                                    padding: '10px 24px',
                                    backgroundColor: '#1976D2',
                                    border: 'none',
                                    borderRadius: '10px',
                                    color: '#ffffff',
                                    cursor: 'pointer',
                                    fontSize: '14px',
                                    fontWeight: '500',
                                    transition: 'all 0.2s ease'
                                },
                                event: {
                                    type: 'click',
                                    method: async () => {
                                        if (!oldPass || !newPass || !confirmPass) {
                                            AlertModal({ title: 'Error', message: 'Please fill in all fields' })
                                            return
                                        }
                                        if (newPass !== confirmPass) {
                                            AlertModal({ title: 'Error', message: 'New passwords do not match' })
                                            return
                                        }
                                        if (newPass.length < 8) {
                                            AlertModal({ title: 'Error', message: 'Password must be at least 8 characters' })
                                            return
                                        }
                                        closeModal()
                                        let loading = Waiting()
                                        document.body.appendChild(loading)
                                        const form = new FormData()
                                        form.append('editResearchChairPassword', 'true')
                                        form.append('oldPass', oldPass)
                                        form.append('newPass', newPass)
                                        form.append('retypePass', confirmPass)
                                        try {
                                            const response = await fetch('/researchChairSettings', {
                                                method: 'POST',
                                                body: form
                                            })
                                            const result = await response.json()
                                            loading.remove()
                                            document.body.appendChild(ConfirmationAlert(result.message, () => {
                                                window.location.reload()
                                            }))
                                        } catch (error) {
                                            loading.remove()
                                            document.body.appendChild(ConfirmationAlert('Error: ' + error.message))
                                        }
                                    },
                                    type2: 'mouseenter',
                                    method2: (e) => {
                                        e.currentTarget.style.backgroundColor = '#1565C0';
                                        e.currentTarget.style.transform = 'translateY(-1px)';
                                    },
                                    type3: 'mouseleave',
                                    method3: (e) => {
                                        e.currentTarget.style.backgroundColor = '#1976D2';
                                        e.currentTarget.style.transform = 'translateY(0)';
                                    }
                                }
                            })
                        ]
                    })
                }
                
                CustomModal({
                    title: 'Change Password',
                    content: modalContent,
                    footer: footer,
                    size: 'small'
                })
            }
            
            return $({
                tag: 'section',
                att: { className: 'chair-settings-card' },
                child: [
                    $({ tag: 'h2', text: 'Account security' }),
                    SettingRow('Username', username, showEditUsernameModal, 'Change'),
                    SettingRow('Password', null, showEditPasswordModal, 'Change')
                ]
            })
        }

        loadUsername()
        return Container()
    }

    return $({
        tag: 'div',
        att: { className: 'chair-settings-grid' },
        child: [left(), right()]
    })
}

const SettingRow = (label, value, onClick, action = 'Edit') => $({
    tag: 'div',
    att: { className: 'chair-settings-row' },
    child: [
        $({ tag: 'div', child: [$({ tag: 'h3', text: label }), value] }),
        $({
            tag: 'button',
            att: { type: 'button' },
            text: action,
            elementHandler: (button) => button.setAttribute('aria-label', `${action} ${label.toLowerCase()}`),
            event: { type: 'click', method: onClick }
        })
    ]
})

export const ResearchChairSettings = () => $({
    tag: 'section',
    externalStyle: '/client/component/researchChairComponent/settings/settings.css',
    att: { className: 'chair-settings' },
    child: [
        $({ tag: 'h1', text: 'Settings' }),
        userInfo()
    ]
})
