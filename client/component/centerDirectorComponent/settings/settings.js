import { $, CapsuOffice, ConfirmationAlert, dataURLtoFile, Move, ResizeImage, SpecialChar, Waiting } from '../../../lib/lib.js'

const userInfo = () => {
    const left = () => {
        let leftMain
        const LabelTop = $({
            tag: 'h2',
            att: { className: 'usersLabel' },
            text: 'Profile'
        })
        const container = ({ child, buttonEvent }) => {
            const getbod = (bod) => {
                if (child) {
                    bod.append(child)
                }
            }
            const leftPart = () => {
                return ($({
                    tag: 'div',
                    style: {
                        width: '85%',
                        height: '100%',
                        margin: 'auto',
                    },
                    elementHandler: getbod
                }))
            }
            const getBot = (bot) => {
                bot.addEventListener('click', buttonEvent)
            }
            const rightBot = () => {

                return ($({
                    tag: 'div',
                    style: {
                        width: '10%',
                        height: '100%',
                        margin: 'auto',
                        justifyContent: 'center',
                        display: 'flex',
                        fontSize: '1.5vw',
                    },
                    child: [
                        $({
                            tag: 'span',
                            att: {
                                className: 'fa fa-edit pointerUser',
                            },
                            elementHandler: getBot
                        })
                    ]
                }))
            }
            return ($({
                tag: 'div',
                att: {
                    className: 'perInfo'
                },
                child: [
                    leftPart(),
                    rightBot()
                ]

            }))
        }

        const UserInfo = ({ data, label }) => {
            const Name = $({
                tag: 'td',
                att: {
                    className: 'userInfoData'
                },
                text: data
            })
            return ($({
                tag: 'table',
                att: {
                    className: 'tableUser'
                },
                child: [
                    Name,
                    $({
                        tag: 'tr',
                        child: [
                            $({
                                tag: 'td',
                                att: {
                                    className: 'userInfoLabel'
                                },
                                text: label
                            })
                        ]
                    })
                ]
            }))
        }
        const buttonEvent = ({ component }) => {
            let content
            const Close = () => {
                return ($({
                    tag: 'div',
                    att: {
                        className: 'fa fa-close closeBotUser',
                    },
                    event: {
                        type: 'click',
                        method: () => {
                            content.remove()
                        }
                    }
                }))
            }
            const getfloater = (element) => {
                content = element
                if (component) {
                    element.appendChild(component)
                }
            }
            leftMain.appendChild($({
                tag: 'div',
                att: {
                    className: 'editUserDiv'
                },
                elementHandler: getfloater,
                child: [Close()]
            }))
        }
        const nameField = () => {
            let data = ''
            const inputField = $({
                tag: 'tr',
                child: [
                    $({
                        tag: 'td',
                        child: [
                            $({
                                tag: 'input',
                                att: {
                                    className: 'nameField',
                                    placeholder: 'Enter full name'
                                },
                                event: {
                                    type: 'input',
                                    method: (el) => {
                                        data = el.target.value
                                    }
                                }
                            })
                        ]
                    })
                ]
            })
            const save = $({
                tag: 'tr',
                child: [
                    $({
                        tag: 'td',
                        style: { textAlign: 'center' },
                        child: [
                            $({
                                tag: 'div',
                                att: {
                                    className: 'saveDivEdit'
                                },
                                text: 'Save',
                                event: {
                                    type: 'click',
                                    method: async () => {
                                        if (confirm("Click ok to CONFIRM")) {
                                            let loading = Waiting()
                                            document.body.appendChild(loading)
                                            const remove = () => {
                                                loading.remove()
                                            }
                                            const form = new FormData();
                                            form.append('changeName', 'true')
                                            form.append('data', data)
                                            await fetch('/settings', {
                                                method: 'POST',
                                                body: form
                                            }).then(res => {
                                                if (res.ok) {
                                                    remove()
                                                    return res.json()
                                                }
                                            })
                                                .then(dat => {
                                                    if (dat.status) {
                                                        document.body.appendChild(ConfirmationAlert(dat.message, () => {
                                                            window.location.reload()
                                                        }))
                                                    } else {
                                                        document.body.appendChild(ConfirmationAlert(dat.message, () => {
                                                            window.location.reload()
                                                        }))
                                                    }
                                                })
                                        }
                                    }
                                }
                            })
                        ]
                    })
                ]
            })
            buttonEvent({
                component: $({
                    tag: 'table',
                    att: {
                        className: 'fieldEditor'
                    },
                    child: [
                        inputField,
                        save
                    ]
                })
            })
        }
        const designation = () => {
            let data
            const textInput = $({
                tag: 'tr',
                child: [
                    $({
                        tag: 'td',
                        child: [
                            $({
                                tag: 'input',
                                att: {
                                    className: 'nameField',
                                    placeholder: 'Enter Designation'
                                },
                                event: {
                                    type: 'input',
                                    method: (el) => {
                                        data = el.target.value
                                    }
                                }
                            })
                        ]
                    })
                ]
            })
            const Save = $({
                tag: 'tr',
                child: [
                    $({
                        tag: 'td',
                        style: { textAlign: 'center' },
                        child: [
                            $({
                                tag: 'div',
                                att: {
                                    className: 'saveDivEdit'
                                },
                                text: 'Save',
                                event: {
                                    type: 'click',
                                    method: async () => {

                                        if (confirm("Click ok to CONFIRM")) {
                                            let loading = Waiting()
                                            document.body.appendChild(loading)
                                            const remove = () => {
                                                loading.remove()
                                            }
                                            const form = new FormData();
                                            form.append('changeDesignation', 'true')
                                            form.append('data', data)
                                            await fetch('/settings', {
                                                method: 'POST',
                                                body: form
                                            }).then(res => {
                                                if (res.ok) {
                                                    remove()
                                                    return res.json()
                                                }
                                            })
                                                .then(dat => {
                                                    if (dat.status) {
                                                        document.body.appendChild(ConfirmationAlert(dat.message, () => {
                                                            window.location.reload()
                                                        }))
                                                    } else {
                                                        document.body.appendChild(ConfirmationAlert(dat.message, () => {
                                                            window.location.reload()
                                                        }))
                                                    }
                                                })
                                        }
                                    }
                                }
                            })
                        ]
                    })
                ]
            })
            buttonEvent({
                component: $({
                    tag: 'table',
                    att: {
                        className: 'fieldEditor'
                    },
                    child: [
                        textInput,
                        Save
                    ]
                })
            })
        }

        const email = () => {
            let data
            const textInput = $({
                tag: 'tr',
                child: [
                    $({
                        tag: 'td',
                        child: [
                            $({
                                tag: 'input',
                                att: {
                                    type: 'email',
                                    className: 'nameField',
                                    placeholder: 'Enter new E-Mailer address'
                                },
                                event: {
                                    type: 'input',
                                    method: (el) => {
                                        data = el.target.value
                                    }
                                }
                            })
                        ]
                    })
                ]
            })
            const Save = $({
                tag: 'tr',
                child: [
                    $({
                        tag: 'td',
                        style: { textAlign: 'center' },
                        child: [
                            $({
                                tag: 'div',
                                att: {
                                    className: 'saveDivEdit'
                                },
                                text: 'Save',
                                event: {
                                    type: 'click',
                                    method: async () => {
                                        if (confirm("Click ok to CONFIRM")) {
                                            let loading = Waiting()
                                            document.body.appendChild(loading)
                                            const remove = () => {
                                                loading.remove()
                                            }
                                            const form = new FormData();
                                            form.append('changeEmail', 'true')
                                            form.append('data', data)
                                            await fetch('/settings', {
                                                method: 'POST',
                                                body: form
                                            }).then(res => {
                                                if (res.ok) {
                                                    remove()
                                                    return res.json()
                                                }
                                            })
                                                .then(dat => {
                                                    if (dat.status) {
                                                        document.body.appendChild(ConfirmationAlert(dat.message, () => {
                                                            window.location.reload()
                                                        }))
                                                    } else {
                                                        document.body.appendChild(ConfirmationAlert(dat.message, () => {
                                                            window.location.reload()
                                                        }))
                                                    }
                                                })
                                        }
                                    }
                                }
                            })
                        ]
                    })
                ]
            })
            buttonEvent({
                component: $({
                    tag: 'table',
                    att: {
                        className: 'fieldEditor'
                    },
                    child: [
                        textInput,
                        Save
                    ]
                })
            })
        }

        const office = () => {
            let data
            const getCampus = (select) => {
                select.appendChild($({
                    tag: 'option',
                    att: {
                        selected: true,
                        innerText: 'Select Campus/Office',
                        disabled: true
                    }
                }))
                CapsuOffice.forEach(val => {
                    select.appendChild($({
                        tag: 'option',
                        att: {
                            innerText: val
                        }
                    }))
                })
            }
            const textInput = $({
                tag: 'tr',
                child: [
                    $({
                        tag: 'td',
                        child: [
                            $({
                                tag: 'select',
                                att: {
                                    className: 'nameField',
                                },
                                elementHandler: getCampus,
                                event: {
                                    type: 'change',
                                    method: (el) => {
                                        data = el.target.value
                                    }
                                }
                            })
                        ]
                    })
                ]
            })
            const Save = $({
                tag: 'tr',
                child: [
                    $({
                        tag: 'td',
                        style: { textAlign: 'center' },
                        child: [
                            $({
                                tag: 'div',
                                att: {
                                    className: 'saveDivEdit'
                                },
                                text: 'Save',
                                event: {
                                    type: 'click',
                                    method: async () => {
                                        if (confirm("Click ok to CONFIRM")) {
                                            let loading = Waiting()
                                            document.body.appendChild(loading)
                                            const remove = () => {
                                                loading.remove()
                                            }
                                            const form = new FormData();
                                            form.append('changeCampus', 'true')
                                            form.append('data', data)
                                            await fetch('/settings', {
                                                method: 'POST',
                                                body: form
                                            }).then(res => {
                                                if (res.ok) {
                                                    remove()
                                                    return res.json()
                                                }
                                            })
                                                .then(dat => {
                                                    if (dat.status) {
                                                        document.body.appendChild(ConfirmationAlert(dat.message, () => {
                                                            window.location.reload()
                                                        }))
                                                    } else {
                                                        document.body.appendChild(ConfirmationAlert(dat.message, () => {
                                                            window.location.reload()
                                                        }))
                                                    }
                                                })
                                        }
                                    }
                                }
                            })
                        ]
                    })
                ]
            })
            buttonEvent({
                component: $({
                    tag: 'table',
                    att: {
                        className: 'fieldEditor'
                    },
                    child: [
                        textInput,
                        Save
                    ]
                })
            })
        }
        return ($({
            tag: 'div',
            att: {
                className: 'leftUserInfo'
            },
            elementHandler: async (el) => {
                el.appendChild(LabelTop)
                leftMain = el
                const form = new FormData()
                form.append('settingsInfo', 'true')
                await fetch('/settings', {
                    method: 'POST',
                    body: form
                }).then(res => res.json())
                    .then(data => {
                        el.appendChild(container({
                            child: UserInfo({
                                data: data.data.fullName,
                                label: 'Full Name'
                            }),
                            buttonEvent: nameField
                        }))
                        el.appendChild(container({
                            child: UserInfo({
                                data: data.data.userType,
                                label: 'Designation'
                            }),
                            buttonEvent: designation
                        }))
                        el.appendChild(container({
                            child: UserInfo({
                                data: data.data.email,
                                label: 'Email address'
                            }),
                            buttonEvent: email
                        }))
                        el.appendChild(container({
                            child: UserInfo({
                                data: data.data.campus,
                                label: 'Office/Campus'
                            }),
                            buttonEvent: office
                        }))
                    })
            },
        }))
    }

    const right = () => {
        let mainRight
        const getMain = (element) => {
            mainRight = element
        }

        const label = $({
            tag: 'h2',
            att: {
                className: 'rightLabel'
            },
            text: 'Account security'
        })

        const UserName = () => {
            return ($({
                tag: 'table',
                att: {
                    className: 'userLabel'
                },
                child: [
                    $({
                        tag: 'tr',
                        child: [
                            $({
                                tag: 'td',
                                att: {
                                    className: 'usernameDisplay'
                                },
                                elementHandler: async (el) => {
                                    const form = new FormData()
                                    form.append('settingsInfo', 'true')
                                    await fetch('/settings', {
                                        method: 'POST',
                                        body: form
                                    }).then(res => res.json())
                                        .then(data => {
                                            el.innerText = data.data.username
                                        })
                                }
                            })
                        ]
                    }),
                    $({
                        tag: 'tr',
                        child: [
                            $({
                                tag: 'td',
                                att: {
                                    className: 'usernameLabel'
                                },
                                text: 'User Name'
                            })
                        ]
                    })
                ]
            }))
        }

        const Container = () => {

            const accBot = ({ name, button }) => {

                const getBot = (element) => {
                    if (button) {
                        element.appendChild($({
                            tag: 'span',
                            att: {
                                className: `${button.class} acBotUser`
                            }
                        }))
                    }
                }

                return ($({
                    tag: 'tr',
                    att: {
                        className: 'trBot'
                    },
                    event: {
                        type: 'click',
                        method: button.method
                    },
                    child: [

                        $({
                            tag: 'td',
                            att: {
                                className: 'acBot'
                            },
                            elementHandler: getBot
                        }),
                        $({
                            tag: 'td',
                            att: {
                                className: 'botName'
                            },
                            text: name
                        }),
                    ]
                }))
            }

            const Password = ({ placeholder, eventMethod }) => {
                let inputRef
                let eyeIconRef

                const togglePassword = (input, eyeIcon) => {
                    if (input.type === 'password') {
                        input.type = 'text';
                        eyeIcon.className = 'fa-solid fa-eye-slash password-eye'
                    } else {
                        input.type = 'password'
                        eyeIcon.className = 'fa-solid fa-eye password-eye'
                    }
                };

                const getInput = (el) => {
                    inputRef = el
                };

                const getEyeIcon = (el) => {
                    eyeIconRef = el
                    el.addEventListener('click', () => togglePassword(inputRef, el))
                };

                return ($({
                    tag: 'div',
                    att: {
                        className: 'passCont'
                    },
                    child: [
                        $({
                            tag: 'input',
                            att: {
                                type: 'password',
                                placeholder: placeholder,
                                maxLength: '20',
                                minLength: '8'
                            },
                            event: {
                                type: 'input',
                                method: eventMethod
                            },
                            elementHandler: (el) => {
                                SpecialChar(el);
                                getInput(el);
                            }
                        }),
                        $({
                            tag: 'span',
                            att: {
                                className: 'fa-solid fa-eye password-eye'
                            },
                            elementHandler: getEyeIcon
                        })
                    ]
                }))
            }

            const mainEditorContainer = ({ content }) => {
                let contain
                const getContain = (elem) => {
                    contain = elem
                    elem.appendChild(Close)
                    content.forEach(val => {
                        contain.appendChild(val())
                    })
                }
                const Close = $({
                    tag: 'span',
                    att: {
                        className: 'fa-solid fa-rectangle-xmark closeRight'
                    },
                    event: {
                        type: 'click',
                        method: () => {
                            contain.remove()
                        }
                    }
                })


                return ($({
                    tag: 'div',
                    att: {
                        className: 'editorCont'
                    },
                    elementHandler: getContain,

                }))
            }

            const SaveButton = ({ Method, url }) => {
                let request = []

                const getSaveBot = (save) => {

                    save.addEventListener('click', async () => {
                        Method(request)
                        if (request && url) {
                            alert(JSON.stringify(request))
                            let loading = Waiting()
                            document.body.appendChild(loading)
                            const remove = () => {
                                loading.remove()
                            }
                            const form = new FormData()
                            request.forEach(val => {
                                form.append(val.reqName, val.reqVal)
                            })
                            await fetch(url, {
                                method: 'POST',
                                body: form
                            }).then(res => {
                                if (res.ok) {
                                    remove()
                                    return res.json()
                                }
                            })
                                .then(dat => {
                                    if (dat.status) {
                                        document.body.appendChild(ConfirmationAlert(dat.message, () => {
                                            window.location.reload()
                                        }))
                                    } else {
                                        document.body.appendChild(ConfirmationAlert(dat.message, () => {
                                            window.location.reload()
                                        }))
                                    }
                                })
                        }
                        request = []
                    })
                }

                return ($({
                    tag: 'div',
                    att: {
                        className: 'saveBotAcc'
                    },
                    text: 'Apply Changes',
                    elementHandler: getSaveBot
                }))
            }



            const changeUserName = () => {
                let userName = ''
                let password = ''
                const EditUserName = () => {

                    const inputUser = () => {
                        return ($({
                            tag: 'div',
                            att: {
                                className: 'userEdit'
                            },
                            child: [
                                $({
                                    tag: 'input',
                                    att: {
                                        placeholder: 'Enter new Username'
                                    },
                                    event: {
                                        type: 'input',
                                        method: (ev) => {
                                            userName = ev.target.value
                                        }
                                    },
                                    elementHandler: SpecialChar
                                })
                            ]
                        }))
                    }


                    return ($({
                        tag: 'div',
                        att: {
                            className: 'editConField'
                        },
                        child: [
                            inputUser(),
                            Password({
                                placeholder: 'Enter Password',
                                eventMethod: (eve) => {
                                    password = eve.target.value
                                }
                            }),
                            SaveButton({
                                url: '/settings',
                                Method: (request) => {
                                    request.push({
                                        reqName: 'editUserName',
                                        reqVal: 'true'
                                    })
                                    request.push({
                                        reqName: 'userNameUpdate',
                                        reqVal: userName
                                    })
                                    request.push({
                                        reqName: 'password',
                                        reqVal: password
                                    })
                                }
                            })
                        ]
                    }))
                }
                mainRight.appendChild(mainEditorContainer({ content: [EditUserName] }))
            }
            const changePassword = () => {
                let prevPass, newPassw, reType
                const EditPassword = () => {
                    const newPass = () => {
                        let passAInput, passAEye, passBInput, passBEye;

                        const togglePassword = (input, eyeIcon) => {
                            if (input.type === 'password') {
                                input.type = 'text';
                                eyeIcon.className = 'fa-solid fa-eye-slash password-eye';
                            } else {
                                input.type = 'password';
                                eyeIcon.className = 'fa-solid fa-eye password-eye';
                            }
                        };

                        const passA = $({
                            tag: 'tr',
                            child: [
                                $({
                                    tag: 'td',
                                    child: [
                                        $({
                                            tag: 'div',
                                            att: {
                                                className: 'passwordWrapper'
                                            },
                                            child: [
                                                $({
                                                    tag: 'input',
                                                    att: {
                                                        type: 'password',
                                                        placeholder: 'Enter new Password',
                                                        maxLength: '20',
                                                        minLength: '8'
                                                    },
                                                    event: {
                                                        type: 'input',
                                                        method: (eve) => {
                                                            newPassw = eve.target.value;
                                                        }
                                                    },
                                                    elementHandler: (el) => {
                                                        SpecialChar(el);
                                                        passAInput = el;
                                                    }
                                                }),
                                                $({
                                                    tag: 'span',
                                                    att: {
                                                        className: 'fa-solid fa-eye password-eye'
                                                    },
                                                    elementHandler: (el) => {
                                                        passAEye = el;
                                                        el.addEventListener('click', () => togglePassword(passAInput, el));
                                                    }
                                                })
                                            ]
                                        })
                                    ]
                                })
                            ]
                        });

                        const passB = $({
                            tag: 'tr',
                            child: [
                                $({
                                    tag: 'td',
                                    child: [
                                        $({
                                            tag: 'div',
                                            att: {
                                                className: 'passwordWrapper'
                                            },
                                            child: [
                                                $({
                                                    tag: 'input',
                                                    att: {
                                                        type: 'password',
                                                        placeholder: 'Re-type Password',
                                                        maxLength: '20',
                                                        minLength: '8'
                                                    },
                                                    event: {
                                                        type: 'input',
                                                        method: (eve) => {
                                                            reType = eve.target.value;
                                                        }
                                                    },
                                                    elementHandler: (el) => {
                                                        SpecialChar(el);
                                                        passBInput = el;
                                                    }
                                                }),
                                                $({
                                                    tag: 'span',
                                                    att: {
                                                        className: 'fa-solid fa-eye password-eye'
                                                    },
                                                    elementHandler: (el) => {
                                                        passBEye = el;
                                                        el.addEventListener('click', () => togglePassword(passBInput, el));
                                                    }
                                                })
                                            ]
                                        })
                                    ]
                                })
                            ]
                        })

                        return ($({
                            tag: 'table',
                            att: {
                                className: 'editPass'
                            },
                            child: [
                                passA,
                                passB
                            ]
                        }))
                    }
                    return ($({
                        tag: 'div',
                        att: {
                            className: 'editConField'
                        },
                        child: [
                            Password({
                                placeholder: 'Enter old Password',
                                eventMethod: (eve) => {
                                    prevPass = eve.target.value
                                }
                            }),
                            newPass(),
                            SaveButton({
                                Method: (request) => {

                                    request.push({
                                        reqName: 'editPassword',
                                        reqVal: 'true'
                                    })
                                    request.push({
                                        reqName: 'oldPass',
                                        reqVal: prevPass
                                    })
                                    request.push({
                                        reqName: 'newPass',
                                        reqVal: newPassw
                                    })
                                    request.push({
                                        reqName: 'retypePass',
                                        reqVal: reType
                                    })
                                },
                                url: '/settings'
                            })
                        ]
                    }))
                }
                mainRight.appendChild(mainEditorContainer({ content: [EditPassword] }))
            }
            return ($({
                tag: 'table',
                att: {
                    className: 'rightClass'
                },
                child: [
                    accBot({
                        name: 'Change Username',
                        button: {
                            class: 'fa-solid fa-user-pen',
                            method: changeUserName
                        }
                    }),
                    accBot({
                        name: 'Change Password',
                        button: {
                            class: 'fa-solid fa-key',
                            method: changePassword
                        }
                    }),
                ]
            }))
        }
        return ($({
            tag: 'div',
            att: {
                className: 'rightUserInfo',
            },
            elementHandler: getMain,
            child: [
                label,
                UserName(),
                Container()
            ]
        }))
    }
    return ($({
        tag: 'div',
        att: {
            className: 'userInfoDiv'
        },
        child: [
            left(),
            right()
        ]
    }))
}

const signature = () => {
    let image
    let pendingFile
    let savedSignature

    const heading = $({ tag: 'h2', text: 'Signature preview' })
    const empty = $({ tag: 'p', att: { className: 'signature-empty' }, text: 'Loading saved signature?' })
    const namePreview = $({ tag: 'p', att: { hidden: true, className: 'signature-name' } })
    const status = $({
        tag: 'p',
        att: { className: 'signature-status' },
        elementHandler: (element) => element.setAttribute('role', 'status')
    })

    const scale = $({
        tag: 'input',
        att: { type: 'range', min: 2, max: 200, step: 2, value: 100, disabled: true },
        event: { type: 'input', method: () => {
            scaleValue.textContent = scale.value + '%'
            resizePreview()
        } }
    })
    const scaleValue = $({ tag: 'output', text: '100%' })
    const previewImage = $({
        tag: 'img',
        att: { alt: 'Electronic signature', hidden: true, draggable: false },
        event: {
            type: 'load',
            method: () => {
                resizePreview()
                previewImage.hidden = false
                empty.hidden = true
            },
            type2: 'error',
            method2: () => {
                previewImage.hidden = true
                empty.hidden = false
                empty.textContent = 'The signature image could not be loaded.'
            }
        }
    })

    const resizePreview = () => {
        const percent = image ? Number(scale.value) : (Number(savedSignature?.scale) || 100)
        previewImage.style.width = previewImage.naturalWidth * percent / 100 + 'px'
    }

    const updateNamePreview = () => {
        namePreview.textContent = name.value.trim()
        namePreview.hidden = !namePreview.textContent
        if (fontSize.validity.valid && fontSize.value) {
            namePreview.style.fontSize = fontSize.value + 'px'
        }
    }
    const name = $({
        tag: 'input',
        att: { type: 'text', placeholder: 'Enter a name for the preview' },
        event: { type: 'input', method: updateNamePreview }
    })
    const fontSize = $({
        tag: 'input',
        att: { type: 'number', min: 2, max: 30, value: 16 },
        event: { type: 'input', method: updateNamePreview }
    })
    const upload = $({
        tag: 'input',
        att: { type: 'file', accept: 'image/png' },
        event: { type: 'change', method: () => {
            const file = upload.files[0]
            if (!file) return

            pendingFile = file
            image = undefined
            save.disabled = true
            scale.disabled = true
            status.textContent = ''
            if (file.type !== 'image/png') {
                status.textContent = 'Choose a PNG image.'
                return
            }

            ResizeImage(file, (dataUrl) => {
                if (pendingFile !== file) return
                image = dataURLtoFile(dataUrl, 'sig.png')
                previewImage.src = dataUrl
                scale.disabled = false
                save.disabled = false
            })
        } }
    })
    const save = $({ tag: 'button', att: { type: 'submit', disabled: true }, text: 'Save signature' })

    const saveSignature = async (event) => {
        event.preventDefault()
        if (!image || save.disabled) return

        save.disabled = true
        upload.disabled = true
        const form = new FormData()
        form.append('saveEsign', 'true')
        form.append('signatureIMG', image)
        form.append('imageRes', scale.value)
        try {
            const response = await fetch('/signature', { method: 'POST', body: form })
            const data = await response.json()
            if (!response.ok || !data.status) {
                throw new Error(data.message || 'The signature could not be saved.')
            }
            status.textContent = 'Signature saved.'
        } catch (error) {
            status.textContent = error.message
        } finally {
            upload.disabled = false
            save.disabled = false
        }
    }

    const loadSavedSignature = async () => {
        const form = new FormData()
        form.append('getSig', 'true')
        try {
            const response = await fetch('/signature', { method: 'POST', body: form })
            if (!response.ok) throw new Error()
            const data = await response.json()
            if (image) return

            savedSignature = data.esign
            if (savedSignature?.url) {
                previewImage.src = savedSignature.url.replace(/^\.\./, '')
            } else {
                empty.textContent = 'Upload a PNG to preview your signature.'
            }
        } catch {
            if (!image) empty.textContent = 'Saved signature unavailable. You can still upload a PNG.'
        }
    }

    const field = (label, ...controls) => $({
        tag: 'label',
        att: { className: 'signature-field' },
        child: [$({ tag: 'span', text: label }), ...controls]
    })
    const preview = $({
        tag: 'div',
        att: { className: 'signature-preview-canvas' },
        elementHandler: (panel) => Move({ panel, object: previewImage }),
        child: [empty, previewImage, namePreview]
    })
    loadSavedSignature()

    return $({
        tag: 'div',
        att: { className: 'sigContainer' },
        child: [
            $({
                tag: 'form',
                att: { className: 'signature-card signature-form' },
                event: { type: 'submit', method: saveSignature },
                child: [
                    $({ tag: 'h2', text: 'Upload signature' }),
                    field('Signature image (PNG)', upload),
                    field('Preview name', name),
                    field('Preview name size (px)', fontSize),
                    field('Signature scale', $({
                        tag: 'span',
                        att: { className: 'signature-scale' },
                        child: [scale, scaleValue]
                    })),
                    save,
                    status
                ]
            }),
            $({
                tag: 'section',
                att: { className: 'signature-card' },
                child: [heading, preview]
            })
        ]
    })
}

const settingsPages = [
    { url: '/user/settings/userInfo', label: 'Profile and security', page: userInfo },
    { url: '/user/settings/signature', label: 'E-signature', page: signature }
]

export const Settings = () => {
    const path = window.location.pathname.replace(/\/$/, '')
    const activePage = settingsPages.find(({ url }) => path === url) ?? settingsPages[0]

    return $({
        tag: 'section',
        externalStyle: '/client/component/centerDirectorComponent/settings/settings.css',
        att: { className: 'researcher-settings' },
        child: [
            $({ tag: 'h1', text: 'Settings' }),
            $({
                tag: 'nav',
                att: { className: 'researcher-settings-nav', ariaLabel: 'Settings' },
                child: settingsPages.map(({ url, label }) => $({
                    tag: 'a',
                    att: { href: url },
                    text: label,
                    elementHandler: (link) => {
                        if (url === activePage.url) {
                            link.setAttribute('aria-current', 'page')
                        }
                    }
                }))
            }),
            activePage.page()
        ]
    })
}
