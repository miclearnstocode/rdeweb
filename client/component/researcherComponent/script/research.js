import { $, ConfirmationAlert, Waiting, DeleteConfirmModal, FileViewerModal, CustomModal, AlertModal } from '../../../lib/lib.js'
import { handleResubmit } from './userUploadComponent/resubmit.js'
import { Print } from "../../otherComponent/comment.js"
import { SymposiumModal } from './userUploadComponent/symposiumModal.js'
import { ResearchChairSubmissionModal } from './userUploadComponent/researchChairSubmission.js'
import { PosterViewModel } from './userUploadComponent/posterViewModal.js'
import { EditSymposiumModal } from './userUploadComponent/editSymposiumModal.js'
import { PosterSubmissionModal } from './userUploadComponent/posterSubmission.js'

//to be implemented:
//Local Symposium Program
//Local In-House Program
//to do fix the print of comments


//cannot submit the paper when the faculty is not in the list of faculty in the capsu.
// View Researches Modal
const openViewResearchesModal = () => {
    let currentModal = null
    let eventSelect, searchInput, tableBody
    let loadResearchDataFn, addResearchToTableFn
    let currentFilter = 'all'

    const buildContent = () => {
        const container = $({
            tag: 'div',
            style: {
                display: 'flex',
                flexDirection: 'column',
                height: '100%',
                minHeight: '500px',
                backgroundColor: '#ffffff'
            }
        })
        const searchContainer = $({
            tag: 'div',
            style: {
                padding: '20px 24px',
                borderBottom: '1px solid #e8ecf0',
                flexShrink: 0,
                display: 'flex',
                gap: '12px',
                alignItems: 'center',
                flexWrap: 'wrap',
                backgroundColor: '#ffffff'
            }
        })

        const eventFilterWrapper = $({
            tag: 'div',
            style: {
                display: 'flex',
                alignItems: 'center',
                backgroundColor: '#f8fafc',
                borderRadius: '12px',
                padding: '10px 16px',
                gap: '10px',
                minWidth: '260px',
                flex: '0 0 auto',
                border: '1px solid #e8ecf0',
                transition: 'all 0.2s ease'
            },
            event: {
                type: 'mouseenter',
                method: (e) => {
                    e.currentTarget.style.borderColor = '#cbd5e1';
                    e.currentTarget.style.backgroundColor = '#f1f5f9';
                },
                type2: 'mouseleave',
                method2: (e) => {
                    e.currentTarget.style.borderColor = '#e8ecf0';
                    e.currentTarget.style.backgroundColor = '#f8fafc';
                }
            }
        })

        const filterIcon = $({
            tag: 'i',
            att: { className: 'fas fa-calendar-alt' },
            style: { color: '#1976D2', fontSize: '16px' }
        })

        eventSelect = $({
            tag: 'select',
            style: {
                flex: 1,
                backgroundColor: 'transparent',
                border: 'none',
                outline: 'none',
                color: '#1a2a3a',
                fontSize: '14px',
                cursor: 'pointer',
                appearance: 'none',
                WebkitAppearance: 'none',
                fontWeight: '500'
            }
        })

        const placeholderOption = $({
            tag: 'option',
            text: 'Select an event...',
            att: { value: '', disabled: true, selected: true },
            style: { color: '#94a3b8' }
        })
        eventSelect.appendChild(placeholderOption)

        eventFilterWrapper.appendChild(filterIcon)
        eventFilterWrapper.appendChild(eventSelect)

        // Search Bar
        const searchWrapper = $({
            tag: 'div',
            style: {
                display: 'flex',
                alignItems: 'center',
                backgroundColor: '#f8fafc',
                borderRadius: '12px',
                padding: '10px 16px',
                gap: '12px',
                flex: 1,
                border: '1px solid #e8ecf0',
                transition: 'all 0.2s ease'
            },
            event: {
                type: 'mouseenter',
                method: (e) => {
                    e.currentTarget.style.borderColor = '#cbd5e1';
                    e.currentTarget.style.backgroundColor = '#f1f5f9';
                },
                type2: 'mouseleave',
                method2: (e) => {
                    e.currentTarget.style.borderColor = '#e8ecf0';
                    e.currentTarget.style.backgroundColor = '#f8fafc';
                }
            }
        })

        const searchIcon = $({
            tag: 'i',
            att: { className: 'fas fa-search' },
            style: { color: '#94a3b8', fontSize: '16px' }
        })

        const debounce = (func, delay) => {
            let timeoutId
            return function (...args) {
                clearTimeout(timeoutId)
                timeoutId = setTimeout(() => func.apply(this, args), delay)
            }
        }

        searchInput = $({
            tag: 'input',
            att: {
                type: 'text',
                placeholder: 'Search by event name, campus/center, author, co-author, presenter, or file name...'
            },
            style: {
                flex: 1,
                backgroundColor: 'transparent',
                border: 'none',
                outline: 'none',
                color: '#1a2a3a',
                fontSize: '14px'
            },
            event: {
                type: 'input',
                method: debounce((e) => {
                    const searchTerm = e.target.value.trim()
                    const selectedEventId = eventSelect.value
                    if (selectedEventId) {
                        loadResearchDataFn(selectedEventId, searchTerm)
                    }
                }, 500)
            }
        })

        searchWrapper.appendChild(searchIcon)
        searchWrapper.appendChild(searchInput)

        searchContainer.appendChild(eventFilterWrapper)
        searchContainer.appendChild(searchWrapper)

        // Table Container
        const tableContainer = $({
            tag: 'div',
            style: {
                flex: 1,
                overflow: 'auto',
                padding: '0 24px 24px 24px'
            }
        })

        const table = $({
            tag: 'table',
            style: {
                width: '100%',
                borderCollapse: 'collapse',
                backgroundColor: '#ffffff',
                borderRadius: '16px',
                overflow: 'hidden'
            }
        })

        // Table Header
        const thead = $({ tag: 'thead' })
        const headerRow = $({
            tag: 'tr',
            style: {
                backgroundColor: '#f8fafc',
                borderBottom: '2px solid #e8ecf0'
            }
        })

        // Updated columns for the research view modal
        const columns = ['Event Name', 'Campus/Center', 'Files']

        columns.forEach(col => {
            headerRow.appendChild($({
                tag: 'th',
                text: col,
                style: {
                    padding: '18px 16px',
                    textAlign: 'left',
                    color: '#475569',
                    fontSize: '13px',
                    fontWeight: '600',
                    letterSpacing: '0.3px',
                    textTransform: 'uppercase',
                    backgroundColor: '#f8fafc'
                }
            }))
        })

        thead.appendChild(headerRow)
        table.appendChild(thead)

        // Table Body
        tableBody = $({ tag: 'tbody' })
        table.appendChild(tableBody)
        tableContainer.appendChild(table)

        container.appendChild(searchContainer)
        container.appendChild(tableContainer)

        return container
    }

    const setTableMessage = (iconClass, mainText, subText = '') => {
        if (!tableBody) return
        tableBody.innerHTML = ''
        const row = $({
            tag: 'tr',
            child: [
                $({
                    tag: 'td',
                    att: { colSpan: 3 },
                    style: { padding: '60px', textAlign: 'center' },
                    child: [
                        $({
                            tag: 'i',
                            att: { className: iconClass },
                            style: { fontSize: '48px', display: 'block', marginBottom: '16px', color: '#94a3b8' }
                        }),
                        $({
                            tag: 'div',
                            text: mainText,
                            style: { fontSize: '16px', marginBottom: '8px', color: '#64748b', fontWeight: '500' }
                        }),
                        ...(subText ? [$({
                            tag: 'div',
                            text: subText,
                            style: { fontSize: '13px', color: '#94a3b8' }
                        })] : [])
                    ]
                })
            ]
        })
        tableBody.appendChild(row)
    }

    const createFileTag = (fileInfo, docId, fileType, fileUrl, presenter) => {
        const fileName = fileInfo.title || fileInfo.name || 'Untitled'
        const isDriveFile = fileUrl && (fileUrl.includes('drive.google.com') || fileUrl.includes('drive.google.com/file/d/'));
        const iconClass = isDriveFile ? 'fab fa-google-drive' : 'fas fa-file-pdf';
        const iconColor = isDriveFile ? '#0F9D58' : '#f44336';
        const bgColor = isDriveFile ? '#E8F5E9' : '#FFEBEE';

        const tag = $({
            tag: 'div',
            style: {
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                backgroundColor: bgColor,
                padding: '6px 12px',
                borderRadius: '8px',
                margin: '4px',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                border: '1px solid transparent'
            },
            att: {
                title: `${fileName} | Presenter: ${presenter || 'Not specified'} | Type: ${isDriveFile ? 'Google Drive' : 'Local PDF'}`
            },
            event: {
                type: 'click',
                method: async () => {
                    let loading = Waiting()
                    document.body.appendChild(loading)
                    const remove = () => {
                        if (loading && loading.remove) {
                            loading.remove()
                        }
                    }

                    const form = new FormData()
                    form.append("checkAccess", "true")
                    form.append("docId", docId)

                    try {
                        const response = await fetch('/requestDocs', {
                            method: 'POST',
                            body: form
                        })

                        if (response.ok) {
                            const dat = await response.json()
                            remove()

                            if (dat.status === 'allowed') {
                                if (fileUrl && (fileUrl.includes('drive.google.com') || fileUrl.includes('drive.google.com/file/d/'))) {
                                    let embedUrl = fileUrl
                                    if (fileUrl.includes('/file/d/')) {
                                        const fileIdMatch = fileUrl.match(/\/d\/([a-zA-Z0-9_-]+)/)
                                        if (fileIdMatch && fileIdMatch[1]) {
                                            embedUrl = `https://drive.google.com/file/d/${fileIdMatch[1]}/preview`
                                        }
                                    }
                                    FileViewerModal(embedUrl, fileName, '#ff9800', { showOpenDrive: true })
                                } else if (fileUrl) {
                                    FileViewerModal(fileUrl, fileName, '#ff9800', { showOpenDrive: false })
                                } else {
                                    AlertModal({ title: 'Error', message: 'File URL not available' })
                                }
                            } else if (dat.status === 'requested') {
                                document.body.appendChild(ConfirmationAlert("Request was sent. Please wait for the response..!", () => {
                                    window.location.reload()
                                }))
                            } else {
                                setTimeout(() => {
                                    if (confirm("You don't have permission to open this file.\nDo you want to send a request?")) {
                                        const req = new Request('/requestDocs')
                                        const formReq = []
                                        formReq.push({ name: 'sendRequest', value: 'true' })
                                        formReq.push({ name: 'docId', value: docId })
                                        req.Post(formReq)
                                        req.Json()
                                        req.Send().then(data => {
                                            document.body.appendChild(ConfirmationAlert(data.message, () => {
                                                window.location.reload()
                                            }))
                                        })
                                    }
                                }, 50)
                            }
                        } else {
                            remove()
                            AlertModal({ title: 'Error', message: 'Error checking access. Please try again.' })
                        }
                    } catch (error) {
                        remove()
                        console.error('Error checking access:', error)
                        AlertModal({ title: 'Error', message: 'Error checking file access. Please try again.' })
                    }
                },
                type2: 'mouseenter',
                method2: (e) => {
                    e.currentTarget.style.transform = 'translateY(-1px)';
                    e.currentTarget.style.borderColor = iconColor;
                    e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)';
                },
                type3: 'mouseleave',
                method3: (e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.borderColor = 'transparent';
                    e.currentTarget.style.boxShadow = 'none';
                }
            },
            child: [
                $({
                    tag: 'i',
                    att: { className: iconClass },
                    style: { color: iconColor, fontSize: '14px' }
                }),
                $({
                    tag: 'span',
                    text: fileName.length > 50 ? fileName.substring(0, 47) + '...' : fileName,
                    style: {
                        color: '#1a2a3a',
                        fontSize: '12px',
                        fontWeight: '500',
                        maxWidth: '200px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                    }
                })
            ]
        })

        return tag
    }

    const loadEventList = async () => {
        if (!eventSelect) return

        eventSelect.disabled = true
        const loadingOption = $({
            tag: 'option',
            text: 'Loading events...',
            att: { value: '', disabled: true },
            style: { color: '#94a3b8' }
        })
        eventSelect.appendChild(loadingOption)

        try {
            const formData = new FormData()
            formData.append('getEventList', 'true')

            const response = await fetch('/eventRequest', {
                method: 'POST',
                body: formData
            })

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`)

            const data = await response.text().then(text => text ? JSON.parse(text) : {})
            loadingOption.remove()

            const events = data.events || data.list || data || []

            if (!Array.isArray(events) || events.length === 0) {
                const noEventsOption = $({
                    tag: 'option',
                    text: 'No events available',
                    att: { value: '', disabled: true },
                    style: { color: '#94a3b8' }
                })
                eventSelect.appendChild(noEventsOption)
                return
            }

            events.forEach(ev => {
                const option = $({
                    tag: 'option',
                    text: ev.name,
                    att: { value: ev.id },
                    style: { color: '#1a2a3a' }
                })
                eventSelect.appendChild(option)
            })

            const preselect = window.currentEventId || parseInt(localStorage.getItem('currentEventId'))
            if (preselect) {
                eventSelect.value = preselect
                loadResearchDataFn(preselect)
            } else {
                setTableMessage('fas fa-hand-pointer', 'Select an event above to view its research documents')
            }

        } catch (err) {
            console.error('Failed to load event list:', err)
            loadingOption && loadingOption.remove()
            const errOption = $({
                tag: 'option',
                text: 'Failed to load events',
                att: { value: '', disabled: true },
                style: { color: '#ef4444' }
            })
            eventSelect.appendChild(errOption)
            setTableMessage('fas fa-exclamation-triangle', 'Could not load event list', err.message)
        } finally {
            eventSelect.disabled = false
        }
    }

    const addResearchToTable = (eventName, location, files) => {
        if (!tableBody) return

        const row = $({
            tag: 'tr',
            att: { 'data-event': `${eventName} ${location} ${files.map(f => f.title || '').join(' ')}` },
            style: {
                borderBottom: '1px solid #f0f2f5',
                transition: 'background-color 0.2s ease'
            },
            event: {
                type: 'mouseenter',
                method: (e) => {
                    e.currentTarget.style.backgroundColor = '#fafbfc';
                },
                type2: 'mouseleave',
                method2: (e) => {
                    e.currentTarget.style.backgroundColor = 'transparent';
                }
            }
        })

        const eventCell = $({
            tag: 'td',
            text: eventName,
            style: {
                padding: '16px 16px',
                color: '#1a2a3a',
                fontSize: '14px',
                verticalAlign: 'top',
                fontWeight: '600'
            }
        })

        const locationCell = $({
            tag: 'td',
            text: location,
            style: {
                padding: '16px 16px',
                color: '#475569',
                fontSize: '14px',
                verticalAlign: 'top'
            }
        })

        const filesCell = $({
            tag: 'td',
            att: { className: 'files-cell' },
            style: { padding: '16px 16px', verticalAlign: 'top' }
        })

        if (files.length === 0) {
            filesCell.appendChild($({
                tag: 'span',
                text: 'No files',
                style: { color: '#94a3b8', fontSize: '13px', fontStyle: 'italic' }
            }))
        } else {
            files.forEach(file => {
                const fileTag = createFileTag(
                    { title: file.title, name: file.title },
                    file.id,
                    file.file_type,
                    file.file,
                    file.author
                )
                filesCell.appendChild(fileTag)
            })
        }

        row.appendChild(eventCell)
        row.appendChild(locationCell)
        row.appendChild(filesCell)
        tableBody.appendChild(row)
    }

    const loadResearchData = async (eventId, searchTerm = '') => {
        if (!tableBody) return

        currentFilter = 'all'

        const statCards = document.querySelectorAll('.stat-card')
        statCards.forEach((card) => {
            card.style.borderColor = '#e8ecf0'
            card.style.boxShadow = '0 1px 3px rgba(0,0,0,0.05), 0 1px 2px rgba(0,0,0,0.03)'
            card.style.transform = 'translateY(0)'
        })

        tableBody.innerHTML = ''

        const loadingRow = $({
            tag: 'tr',
            child: [
                $({
                    tag: 'td',
                    att: { colSpan: 3 },
                    style: { padding: '60px', textAlign: 'center' },
                    child: [
                        $({
                            tag: 'i',
                            att: { className: 'fas fa-spinner fa-pulse' },
                            style: { fontSize: '40px', display: 'block', marginBottom: '16px', color: '#1976D2' }
                        }),
                        $({
                            tag: 'div',
                            text: searchTerm ? `Searching for "${searchTerm}"...` : 'Loading research documents...',
                            style: { fontSize: '14px', color: '#64748b' }
                        })
                    ]
                })
            ]
        })
        tableBody.appendChild(loadingRow)

        try {
            const formData = new FormData()
            formData.append('researchFile', 'true')
            formData.append('eventId', eventId)
            if (searchTerm) {
                formData.append('search', searchTerm)
            }

            const response = await fetch('/uploadFacultyDocs', {
                method: 'POST',
                body: formData
            })

            loadingRow.remove()

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`)

            const data = await response.text().then(text => text ? JSON.parse(text) : {})

            if (data.status === false && (!data.list || data.list.length === 0)) {
                throw new Error(data.message || 'Server returned an error')
            }

            if (data.list && data.list.length > 0) {
                data.list.forEach(group => {
                    if (group.list && group.list.length > 0) {
                        addResearchToTable(
                            group.name,
                            group.location,
                            group.list
                        )
                    }
                })

                if (searchTerm && data.list.length === 0) {
                    setTableMessage('fas fa-search', 'No matching results found', `No documents match "${searchTerm}"`)
                }
            } else {
                if (searchTerm) {
                    setTableMessage('fas fa-search', 'No matching results found', `No documents match "${searchTerm}"`)
                } else {
                    setTableMessage('fas fa-folder-open', 'No research documents available', 'Upload documents to view them here')
                }
            }

        } catch (error) {
            console.error('Error loading research data:', error)
            loadingRow.remove && loadingRow.remove()

            tableBody.innerHTML = ''
            const errorRow = $({
                tag: 'tr',
                child: [
                    $({
                        tag: 'td',
                        att: { colSpan: 3 },
                        style: { padding: '60px', textAlign: 'center' },
                        child: [
                            $({
                                tag: 'i',
                                att: { className: 'fas fa-exclamation-triangle' },
                                style: { fontSize: '40px', display: 'block', marginBottom: '16px', color: '#ef4444' }
                            }),
                            $({
                                tag: 'div',
                                text: 'Failed to load research documents',
                                style: { fontSize: '16px', marginBottom: '8px', color: '#1a2a3a', fontWeight: '500' }
                            }),
                            $({
                                tag: 'div',
                                text: error.message,
                                style: { fontSize: '13px', color: '#94a3b8', marginBottom: '16px' }
                            }),
                            $({
                                tag: 'button',
                                text: 'Retry',
                                style: {
                                    marginTop: '8px',
                                    padding: '10px 24px',
                                    backgroundColor: '#1976D2',
                                    border: 'none',
                                    borderRadius: '8px',
                                    color: '#fff',
                                    cursor: 'pointer',
                                    fontSize: '13px',
                                    fontWeight: '600',
                                    transition: 'all 0.2s ease'
                                },
                                event: {
                                    type: 'click',
                                    method: () => {
                                        tableBody.innerHTML = ''
                                        loadResearchData(eventId, searchTerm)
                                    },
                                    type2: 'mouseenter',
                                    method2: (e) => {
                                        e.currentTarget.style.backgroundColor = '#1565C0';
                                    },
                                    type3: 'mouseleave',
                                    method3: (e) => {
                                        e.currentTarget.style.backgroundColor = '#1976D2';
                                    }
                                }
                            })
                        ]
                    })
                ]
            })
            tableBody.appendChild(errorRow)
        }
    }

    loadResearchDataFn = loadResearchData
    addResearchToTableFn = addResearchToTable

    const wireEvents = () => {
        if (eventSelect) {
            eventSelect.addEventListener('change', (e) => {
                const selectedId = parseInt(e.target.value)
                if (!selectedId) return
                if (searchInput) searchInput.value = ''
                loadResearchDataFn(selectedId)
            })
        }
    }

    const content = buildContent()
    wireEvents()

    currentModal = CustomModal({
        title: 'Submitted Research Documents',
        content: content,
        size: 'large',
        onClose: () => {
            currentModal = null
        }
    })

    // Load events after modal is open
    setTimeout(() => {
        loadEventList()
    }, 100)
}

export const Research = () => {
    let currentFilter = 'all'
    // Utility to update stats cards
    const updateStatsFromData = (total, pending, accepted, rejected) => {
        const statsContainer = document.querySelector('.stats-container')
        if (!statsContainer) return

        const statValues = statsContainer.querySelectorAll('.stat-value')
        if (statValues.length >= 4) {
            statValues[0].innerText = total
            statValues[1].innerText = pending
            statValues[2].innerText = accepted
            statValues[3].innerText = rejected
        }
    }

    const refreshStats = () => {
        if (!documentsTable) return
        const rows = documentsTable.querySelectorAll('tbody tr:not(.empty-state-row):not(.loading-row)')
        let total = rows.length
        let pending = 0
        let accepted = 0
        let rejected = 0

        rows.forEach(row => {
            const statusCell = row.cells[1]
            if (statusCell) {
                const statusText = statusCell.innerText.toLowerCase().trim()
                // If status is empty or null, treat as pending
                if (statusText === '' || statusText === '—' || statusText === 'pending proposal') {
                    pending++
                } else if (statusText.includes('accepted')) {
                    accepted++
                } else if (statusText.includes('rejected')) {
                    rejected++
                } else if (statusText.includes('pending')) {
                    pending++
                }
            }
        })

        updateStatsFromData(total, pending, accepted, rejected)
    }

    const filterTableByStatus = (status) => {
        if (!documentsTable) return

        const rows = documentsTable.querySelectorAll('tbody tr:not(.empty-state-row):not(.loading-row)')
        currentFilter = status

        rows.forEach(row => {
            const statusCell = row.cells[1] // Status column
            if (statusCell) {
                // Get the raw status text
                const statusText = statusCell.innerText.toLowerCase().trim()

                // Check if it's empty or null - treat as pending
                let isPending = statusText.includes('pending') || statusText === '' || statusText === '—' || statusText === 'pending proposal'

                if (status === 'all') {
                    row.style.display = ''
                } else if (status === 'pending') {
                    row.style.display = isPending ? '' : 'none'
                } else if (status === 'accepted') {
                    row.style.display = statusText.includes('accepted') ? '' : 'none'
                } else if (status === 'rejected') {
                    row.style.display = statusText.includes('rejected') ? '' : 'none'
                }
            }
        })

        // Update active state on stat cards
        const statCards = document.querySelectorAll('.stat-card')
        statCards.forEach((card, index) => {
            const cardStatus = ['all', 'pending', 'accepted', 'rejected'][index]
            if (cardStatus === status) {
                card.style.borderColor = getStatusColor(cardStatus)
                card.style.boxShadow = `0 0 0 2px ${getStatusColor(cardStatus)}40, 0 12px 24px rgba(0,0,0,0.08)`
                card.style.transform = 'translateY(-4px)'
            } else {
                card.style.borderColor = '#e8ecf0'
                card.style.boxShadow = '0 1px 3px rgba(0,0,0,0.05), 0 1px 2px rgba(0,0,0,0.03)'
                card.style.transform = 'translateY(0)'
            }
        })
    }

    const getStatusColor = (status) => {
        const colors = {
            all: '#1976D2',
            pending: '#FF9800',
            accepted: '#4CAF50',
            rejected: '#f44336'
        }
        return colors[status] || '#1976D2'
    }

    const applyCurrentFilter = () => {
        if (currentFilter && currentFilter !== 'all') {
            filterTableByStatus(currentFilter)
        }
    }

    let documentsTable
    let uploadModal
    let formData = {
        eventName: '',
        title: '',
        campus: '',
        category: '',
        presenter: '',
        author: '',
        coAuthors: [],
        researchFile: null,
        programFile: null,
        endorsementFile: null,
        certificateFile: null,
        date_started: null,
        date_completed: null
    }

    // Center categories mapping
    const centerCategoryMapping = {
        "Crop Science Research & Developement Center (CSRDC)": ["Natural / Biological"],
        "Livestock Research & Development Center (LRDC)": ["Natural / Biological"],
        "Fisheries Research & Development Center (FRDC)": ["Natural / Biological"],
        "Food and Industrial Technology Research & Development Center (FITRDC)": ["Food"],
        "Social Science Research & Development Center (SSRDC)": ["Social Science"],
        "Machinery and Agricultural Technology Engineering Center (MATEC)": ["Development"],
        "Coconut Research and Development Center (Coco RDC)": ["Natural / Biological"],
        "Extension (Extension)": ["Extension"]
    }

    // Build reverse mapping
    const categoryToCenters = {}
    Object.entries(centerCategoryMapping).forEach(([center, categories]) => {
        categories.forEach(category => {
            if (!categoryToCenters[category]) categoryToCenters[category] = []
            categoryToCenters[category].push(center)
        })
    })

    // Categories list
    const categories = [
        "Social Science", "Natural / Biological", "Food", "Development",
        "Extension"
    ]

    const getStatusBadge = (status) => {
        const styles = {
            pending: { bg: '#E6A017', text: 'Pending Proposal', icon: 'fa-clock' },
            accepted: { bg: '#2E7D32', text: 'Proposal Accepted', icon: 'fa-check-circle' },
            rejected: { bg: '#D32F2F', text: 'Rejected Proposal', icon: 'fa-times-circle' },
            review: { bg: '#1976D2', text: 'Under Review', icon: 'fa-eye' },
            revision_pending: { bg: '#7B1FA2', text: 'Waiting for Revised Paper', icon: 'fa-exclamation-circle' },
            revision_submitted: { bg: '#4527A0', text: 'Revised Paper Submitted', icon: 'fa-paper-plane' },
            revision_accepted: { bg: '#00695C', text: 'Revised Paper Accepted', icon: 'fa-check-double' },
            revision_rejected: { bg: '#C2185B', text: 'Rejected Revised Paper', icon: 'fa-times-circle' }
        }
        const normalizedStatus = (status || '').toLowerCase()

        // If status is empty or null, treat as pending
        if (!normalizedStatus || normalizedStatus === '') {
            const config = styles.pending
            return $({
                tag: 'span',
                style: {
                    backgroundColor: config.bg,
                    color: 'white',
                    padding: '4px 12px',
                    borderRadius: '20px',
                    fontSize: '12px',
                    fontWeight: '500',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px'
                },
                child: [
                    $({ tag: 'i', att: { className: `fas ${config.icon}` }, style: { fontSize: '11px' } }),
                    $({ tag: 'span', text: config.text })
                ]
            })
        }

        const config = styles[normalizedStatus] || styles.pending

        return $({
            tag: 'span',
            style: {
                backgroundColor: config.bg,
                color: 'white',
                padding: '4px 12px',
                borderRadius: '20px',
                fontSize: '12px',
                fontWeight: '500',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
            },
            child: [
                $({ tag: 'i', att: { className: `fas ${config.icon}` }, style: { fontSize: '11px' } }),
                $({ tag: 'span', text: config.text })
            ]
        })
    }

    const createActionButtons = (rowData, hideEditDelete = false) => {
        const container = $({
            tag: 'div',
            style: {
                display: 'flex',
                gap: '8px',
                justifyContent: 'flex-start',
                flexWrap: 'nowrap',
                alignItems: 'center'
            }
        })

        // Get current status
        const currentStatus = (rowData.status || '').toLowerCase()

        // Define visibility rules based on your table
        const showComments = !['pending', 'revision_pending'].includes(currentStatus)
        const showEdit = ['pending', 'revision_pending', 'revision_submitted', 'revision_rejected'].includes(currentStatus)
        const showDelete = ['pending', 'revision_pending', 'revision_submitted', 'revision_rejected', 'rejected'].includes(currentStatus)
        const showResubmit = currentStatus === 'rejected'

        // Button style configurations
        const buttonConfigs = {
            comments: {
                background: '#E8F5E9',
                hover: '#C8E6C9',
                icon: '#2E7D32',
                iconClass: 'fa-comment-dots'
            },
            edit: {
                background: '#FFF3E0',
                hover: '#FFE0B2',
                icon: '#E6A017',
                iconClass: 'fa-edit'
            },
            delete: {
                background: '#FFEBEE',
                hover: '#FFCDD2',
                icon: '#D32F2F',
                iconClass: 'fa-trash-alt'
            },
            resubmit: {
                background: '#E3F2FD',
                hover: '#BBDEFB',
                icon: '#1976D2',
                iconClass: 'fa-redo'
            }
        }

        const addTooltip = (element, text) => {
            element.style.position = 'relative';
            element.addEventListener('mouseenter', (e) => {
                const tooltip = document.createElement('div');
                tooltip.textContent = text;
                tooltip.style.cssText = `
                    position: absolute;
                    bottom: 100%;
                    left: 50%;
                    transform: translateX(-50%);
                    background: #1a2a3a;
                    color: white;
                    padding: 4px 10px;
                    border-radius: 6px;
                    font-size: 11px;
                    font-weight: 500;
                    white-space: nowrap;
                    margin-bottom: 8px;
                    z-index: 1000;
                    pointer-events: none;
                    box-shadow: 0 2px 8px rgba(0,0,0,0.15);
                `;
                e.currentTarget.style.position = 'relative';
                e.currentTarget.appendChild(tooltip);

                e.currentTarget.addEventListener('mouseleave', () => {
                    if (tooltip && tooltip.remove) tooltip.remove();
                }, { once: true });
            });
            return element;
        };

        // View Comments button
        if (showComments) {
            const viewCommentsBtn = $({
                tag: 'button',
                att: { className: 'action-btn view-comments-btn', title: 'View Comments' },
                style: {
                    background: buttonConfigs.comments.background,
                    border: 'none',
                    borderRadius: '10px',
                    padding: '8px 12px',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    backdropFilter: 'blur(4px)'
                },
                child: [
                    $({
                        tag: 'i',
                        att: { className: `fas ${buttonConfigs.comments.iconClass}` },
                        style: { color: buttonConfigs.comments.icon, fontSize: '15px' }
                    })
                ],
                event: {
                    type: 'click',
                    method: () => viewComments(rowData),
                    type2: 'mouseenter',
                    method2: (e) => {
                        e.currentTarget.style.background = buttonConfigs.comments.hover;
                        e.currentTarget.style.transform = 'translateY(-2px)';
                    },
                    type3: 'mouseleave',
                    method3: (e) => {
                        e.currentTarget.style.background = buttonConfigs.comments.background;
                        e.currentTarget.style.transform = 'translateY(0)';
                    }
                }
            });
            addTooltip(viewCommentsBtn, 'View Comments');
            container.appendChild(viewCommentsBtn);
        }

        // Edit button
        if (!hideEditDelete && showEdit) {
            const editBtn = $({
                tag: 'button',
                att: { className: 'action-btn edit-btn', title: 'Edit Document' },
                style: {
                    background: buttonConfigs.edit.background,
                    border: 'none',
                    borderRadius: '10px',
                    padding: '8px 12px',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    backdropFilter: 'blur(4px)'
                },
                child: [
                    $({
                        tag: 'i',
                        att: { className: `fas ${buttonConfigs.edit.iconClass}` },
                        style: { color: buttonConfigs.edit.icon, fontSize: '15px' }
                    })
                ],
                event: {
                    type: 'click',
                    method: () => editDocument(rowData),
                    type2: 'mouseenter',
                    method2: (e) => {
                        e.currentTarget.style.background = buttonConfigs.edit.hover;
                        e.currentTarget.style.transform = 'translateY(-2px)';
                    },
                    type3: 'mouseleave',
                    method3: (e) => {
                        e.currentTarget.style.background = buttonConfigs.edit.background;
                        e.currentTarget.style.transform = 'translateY(0)';
                    }
                }
            });
            addTooltip(editBtn, 'Edit Document');
            container.appendChild(editBtn);
        }

        // Delete button
        if (!hideEditDelete && showDelete) {
            const deleteBtn = $({
                tag: 'button',
                att: { className: 'action-btn delete-btn', title: 'Delete Document' },
                style: {
                    background: buttonConfigs.delete.background,
                    border: 'none',
                    borderRadius: '10px',
                    padding: '8px 12px',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    backdropFilter: 'blur(4px)'
                },
                child: [
                    $({
                        tag: 'i',
                        att: { className: `fas ${buttonConfigs.delete.iconClass}` },
                        style: { color: buttonConfigs.delete.icon, fontSize: '15px' }
                    })
                ],
                event: {
                    type: 'click',
                    method: () => deleteDocument(rowData),
                    type2: 'mouseenter',
                    method2: (e) => {
                        e.currentTarget.style.background = buttonConfigs.delete.hover;
                        e.currentTarget.style.transform = 'translateY(-2px)';
                    },
                    type3: 'mouseleave',
                    method3: (e) => {
                        e.currentTarget.style.background = buttonConfigs.delete.background;
                        e.currentTarget.style.transform = 'translateY(0)';
                    }
                }
            });
            addTooltip(deleteBtn, 'Delete Document');
            container.appendChild(deleteBtn);
        }

        // Resubmit button (only for rejected)
        if (showResubmit) {
            const resubmitBtn = $({
                tag: 'button',
                att: { className: 'action-btn resubmit-btn', title: 'Resubmit Document' },
                style: {
                    background: buttonConfigs.resubmit.background,
                    border: 'none',
                    borderRadius: '10px',
                    padding: '8px 12px',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    backdropFilter: 'blur(4px)'
                },
                child: [
                    $({
                        tag: 'i',
                        att: { className: `fas ${buttonConfigs.resubmit.iconClass}` },
                        style: { color: buttonConfigs.resubmit.icon, fontSize: '15px' }
                    })
                ],
                event: {
                    type: 'click',
                    method: (e) => {
                        e.stopPropagation();
                        handleResubmit(rowData.endorsement_id);
                    },
                    type2: 'mouseenter',
                    method2: (e) => {
                        e.currentTarget.style.background = buttonConfigs.resubmit.hover;
                        e.currentTarget.style.transform = 'translateY(-2px)';
                    },
                    type3: 'mouseleave',
                    method3: (e) => {
                        e.currentTarget.style.background = buttonConfigs.resubmit.background;
                        e.currentTarget.style.transform = 'translateY(0)';
                    }
                }
            });
            addTooltip(resubmitBtn, 'Resubmit Document');
            container.appendChild(resubmitBtn);
        }

        return container;
    }

    // View Comments
    const viewComments = (doc) => {
        let commentsBody
        let commentsData = []
        let modalInstance = null
        let isRejected = false
        let printContainerRef = null
        let footerContainerRef = null

        // Helper to strip HTML tags and clean text
        const cleanText = (html) => {
            if (!html) return '';
            let text = html.replace(/<[^>]*>/g, '');
            text = text.replace(/&nbsp;/g, ' ');
            text = text.replace(/&amp;/g, '&');
            text = text.replace(/&lt;/g, '<');
            text = text.replace(/&gt;/g, '>');
            text = text.replace(/&quot;/g, '"');
            text = text.replace(/&#39;/g, "'");
            text = text.replace(/\s+/g, ' ').trim();
            return text;
        };

        // Print from the rendered canvas - captures ONLY the A4 pages
        const printCommentsFromCanvas = () => {
            const allPages = document.querySelectorAll('.comment-page');
            
            if (allPages.length === 0) {
                AlertModal({
                    title: 'No Pages',
                    message: 'No pages to print.'
                });
                return;
            }

            console.log('Total pages found:', allPages.length);

            let pagesHTML = '';
            allPages.forEach((page, index) => {
                const clone = page.cloneNode(true);
                const pageNum = clone.querySelector('.page-number');
                if (pageNum) {
                    pageNum.textContent = `Page ${index + 1} of ${allPages.length}`;
                }
                pagesHTML += clone.outerHTML;
            });

            const printWindow = window.open('', '_blank', 'width=900,height=700,toolbar=0,scrollbars=1,status=0');
            if (!printWindow) {
                AlertModal({
                    title: 'Popup Blocked',
                    message: 'Please allow popups to print comments.'
                });
                return;
            }

            const totalPages = allPages.length;
            const docTitle = doc.title || doc.doc_title || 'Document';

            printWindow.document.write('<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Review Comments - ' + docTitle + '</title>');
            printWindow.document.write(`
                <style>
                    * { margin: 0; padding: 0; box-sizing: border-box; }
                    
                    html, body {
                        margin: 0 !important;
                        padding: 0 !important;
                        background: white !important;
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                        width: 100% !important;
                        height: 100% !important;
                    }

                    @page {
                        margin: 0;
                        size: A4 portrait;
                    }

                    @media print {
                        html, body {
                            margin: 0 !important;
                            padding: 0 !important;
                            background: white !important;
                            -webkit-print-color-adjust: exact !important;
                            print-color-adjust: exact !important;
                        }

                        .comment-page {
                            page-break-after: always !important;
                            page-break-inside: avoid !important;
                            box-shadow: none !important;
                            border-radius: 0 !important;
                            margin: 0 !important;
                            padding: 0 !important;
                            width: 100% !important;
                            height: 29.7cm !important;
                            overflow: hidden !important;
                            position: relative !important;
                            background: white !important;
                            display: flex !important;
                            flex-direction: column !important;
                        }

                        .comment-page:last-child {
                            page-break-after: auto !important;
                        }

                        .page-background {
                            position: absolute !important;
                            top: 0 !important;
                            left: 0 !important;
                            right: 0 !important;
                            bottom: 0 !important;
                            z-index: 1 !important;
                            pointer-events: none !important;
                            overflow: hidden !important;
                        }

                        .page-background img {
                            width: 100% !important;
                            height: 100% !important;
                            object-fit: cover !important;
                            object-position: center center !important;
                            display: block !important;
                        }

                        .page-content {
                            position: relative !important;
                            z-index: 2 !important;
                            padding: 4cm 1.5cm 4cm 1.5cm !important;
                            width: 100% !important;
                            min-height: 29.7cm !important;
                            box-sizing: border-box !important;
                            background: transparent !important;
                            text-align: justify !important;
                        }

                        .page-number {
                            position: absolute !important;
                            bottom: 4cm !important;
                            right: 1.5cm !important;
                            font-size: 10pt !important;
                            color: #666 !important;
                            z-index: 3 !important;
                            font-weight: normal !important;
                        }

                        .content-inner {
                            height: 100% !important;
                            overflow: hidden !important;
                        }

                        table {
                            width: 100% !important;
                            border-collapse: collapse !important;
                            font-size: 10pt !important;
                            font-family: Arial, sans-serif !important;
                        }
                        td {
                            padding: 2mm 3mm !important;
                            border-bottom: 1px solid #e0e0e0 !important;
                            font-size: 10pt !important;
                            font-family: Arial, sans-serif !important;
                        }
                        hr {
                            border: none !important;
                            border-top: 1.5px solid #c0c0c0 !important;
                            margin: 4mm 0 6mm 0 !important;
                        }
                        .evaluator-block {
                            margin-bottom: 5mm !important;
                            page-break-inside: avoid !important;
                        }
                        .evaluator-name {
                            font-size: 12pt !important;
                            font-weight: bold !important;
                            color: #1a237e !important;
                            margin-bottom: 2mm !important;
                            border-bottom: 2px solid #1a237e !important;
                            padding-bottom: 1mm !important;
                        }
                        .comment-block {
                            margin-bottom: 2mm !important;
                        }
                        .comment-label {
                            font-weight: bold !important;
                            font-size: 10pt !important;
                            color: #37474f !important;
                            margin-bottom: 0.5mm !important;
                        }
                        .comment-text {
                            font-size: 10pt !important;
                            line-height: 1.6 !important;
                            color: #263238 !important;
                            padding-left: 3mm !important;
                            word-break: break-word !important;
                            text-align: left !important;
                        }
                        .no-comments {
                            padding: 2mm 3mm !important;
                            color: #6c757d !important;
                            font-style: italic !important;
                            font-size: 10pt !important;
                            text-align: center !important;
                        }

                        *::-webkit-scrollbar {
                            display: none !important;
                            width: 0px !important;
                            height: 0px !important;
                        }
                    }

                    @media screen {
                        body {
                            padding: 20px;
                            background: #e8ecf0;
                            display: flex;
                            flex-direction: column;
                            align-items: center;
                            gap: 24px;
                        }

                        .comment-page {
                            width: 21cm !important;
                            height: 29.7cm !important;
                            margin: 0 auto !important;
                            box-shadow: 0 4px 24px rgba(0, 0, 0, 0.15) !important;
                            border-radius: 4px !important;
                            background: white !important;
                            position: relative !important;
                            overflow: hidden !important;
                            flex-shrink: 0 !important;
                        }

                        .page-background {
                            position: absolute !important;
                            top: 0 !important;
                            left: 0 !important;
                            right: 0 !important;
                            bottom: 0 !important;
                            z-index: 1 !important;
                            pointer-events: none !important;
                            overflow: hidden !important;
                        }

                        .page-background img {
                            width: 100% !important;
                            height: 100% !important;
                            object-fit: cover !important;
                            object-position: center center !important;
                            display: block !important;
                        }

                        .page-content {
                            position: relative !important;
                            z-index: 2 !important;
                            padding: 4cm 1.5cm 4cm 1.5cm !important;
                            width: 100% !important;
                            min-height: 29.7cm !important;
                            box-sizing: border-box !important;
                            background: transparent !important;
                            text-align: justify !important;
                        }

                        .page-number {
                            position: absolute !important;
                            bottom: 4cm !important;
                            right: 1.5cm !important;
                            font-size: 10pt !important;
                            color: #666 !important;
                            z-index: 3 !important;
                            font-weight: normal !important;
                        }

                        .content-inner {
                            height: 100% !important;
                            overflow: hidden !important;
                        }

                        table {
                            width: 100% !important;
                            border-collapse: collapse !important;
                            font-size: 10pt !important;
                            font-family: Arial, sans-serif !important;
                        }
                        td {
                            padding: 2mm 3mm !important;
                            border-bottom: 1px solid #e0e0e0 !important;
                            font-size: 10pt !important;
                            font-family: Arial, sans-serif !important;
                        }
                        hr {
                            border: none !important;
                            border-top: 1.5px solid #c0c0c0 !important;
                            margin: 4mm 0 6mm 0 !important;
                        }
                        .evaluator-block {
                            margin-bottom: 5mm !important;
                            page-break-inside: avoid !important;
                        }
                        .evaluator-name {
                            font-size: 12pt !important;
                            font-weight: bold !important;
                            color: #1a237e !important;
                            margin-bottom: 2mm !important;
                            border-bottom: 2px solid #1a237e !important;
                            padding-bottom: 1mm !important;
                        }
                        .comment-block {
                            margin-bottom: 2mm !important;
                        }
                        .comment-label {
                            font-weight: bold !important;
                            font-size: 10pt !important;
                            color: #37474f !important;
                            margin-bottom: 0.5mm !important;
                        }
                        .comment-text {
                            font-size: 10pt !important;
                            line-height: 1.6 !important;
                            color: #263238 !important;
                            padding-left: 3mm !important;
                            word-break: break-word !important;
                            text-align: left !important;
                        }
                        .no-comments {
                            padding: 2mm 3mm !important;
                            color: #6c757d !important;
                            font-style: italic !important;
                            font-size: 10pt !important;
                            text-align: center !important;
                        }
                    }
                </style>
            `);
            printWindow.document.write('</head><body>');
            printWindow.document.write(pagesHTML);
            printWindow.document.write('</body></html>');
            printWindow.document.close();

            printWindow.onload = function() {
                const images = printWindow.document.querySelectorAll('img');
                let loaded = 0;
                const total = images.length;
                
                const doPrint = () => {
                    setTimeout(() => {
                        printWindow.focus();
                        printWindow.print();
                    }, 500);
                };
                
                if (total === 0) {
                    doPrint();
                } else {
                    images.forEach(img => {
                        if (img.complete) {
                            loaded++;
                        } else {
                            img.onload = () => {
                                loaded++;
                                if (loaded === total) doPrint();
                            };
                            img.onerror = () => {
                                loaded++;
                                if (loaded === total) doPrint();
                            };
                        }
                    });
                    if (loaded === total) doPrint();
                }
            };
        };

        // Update footer to show/hide print button
        const updateFooterWithPrintButton = () => {
            if (!footerContainerRef) return;
            
            footerContainerRef.innerHTML = '';
            
            // Show Print button if there are comments and not rejected
            if (commentsData && commentsData.length > 0 && !isRejected) {
                const printBtn = $({
                    tag: 'button',
                    style: {
                        padding: '10px 24px',
                        backgroundColor: '#28a745',
                        border: 'none',
                        borderRadius: '10px',
                        color: '#fff',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        fontSize: '14px',
                        fontWeight: '500',
                        transition: 'all 0.2s ease',
                        boxShadow: '0 2px 4px rgba(40, 167, 69, 0.2)'
                    },
                    child: [
                        $({ tag: 'i', att: { className: 'fas fa-print' }, style: { fontSize: '14px' } }),
                        $({ tag: 'span', text: 'Print Comments' })
                    ],
                    event: {
                        type: 'click',
                        method: () => {
                            if (modalInstance && modalInstance.closeModal) {
                                modalInstance.closeModal();
                            }
                            printCommentsFromCanvas();
                        },
                        type2: 'mouseenter',
                        method2: (e) => {
                            e.currentTarget.style.backgroundColor = '#218838';
                            e.currentTarget.style.transform = 'translateY(-2px)';
                            e.currentTarget.style.boxShadow = '0 4px 12px rgba(40, 167, 69, 0.3)';
                        },
                        type3: 'mouseleave',
                        method3: (e) => {
                            e.currentTarget.style.backgroundColor = '#28a745';
                            e.currentTarget.style.transform = 'translateY(0)';
                            e.currentTarget.style.boxShadow = '0 2px 4px rgba(40, 167, 69, 0.2)';
                        }
                    }
                });
                footerContainerRef.appendChild(printBtn);
            }

            // Always show Close button
            const closeBtn = $({
                tag: 'button',
                text: 'Close',
                style: {
                    padding: '10px 28px',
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
                    method: () => {
                        if (modalInstance && modalInstance.closeModal) {
                            modalInstance.closeModal();
                        }
                    },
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
            });
            footerContainerRef.appendChild(closeBtn);
        };

        // Build the content for the modal
        const buildContent = () => {
            const container = $({
                tag: 'div',
                style: {
                    display: 'flex',
                    flexDirection: 'column',
                    height: '100%',
                    minHeight: '500px',
                    backgroundColor: '#e8ecf0',
                    padding: '20px',
                    overflow: 'auto'
                }
            });

            commentsBody = $({
                tag: 'div',
                id: 'commentsCanvasContainer',
                style: {
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '24px',
                    padding: '10px 0',
                    minHeight: '400px'
                }
            });

            // Show loading state
            commentsBody.appendChild($({
                tag: 'div',
                style: { 
                    textAlign: 'center', 
                    padding: '60px 20px', 
                    color: '#94a3b8',
                    fontFamily: 'Inter, sans-serif'
                },
                child: [
                    $({ 
                        tag: 'i', 
                        att: { className: 'fas fa-spinner fa-pulse' }, 
                        style: { fontSize: '32px', color: '#1976D2', marginBottom: '16px', display: 'block' } 
                    }),
                    $({ tag: 'div', text: 'Loading comments...', style: { fontSize: '14px' } })
                ]
            }));

            container.appendChild(commentsBody);
            return container;
        };

        // Build footer
        const buildFooter = ({ closeModal }) => {
            footerContainerRef = $({
                tag: 'div',
                style: {
                    display: 'flex',
                    justifyContent: 'flex-end',
                    gap: '12px',
                    width: '100%',
                    padding: '8px 0'
                }
            });
            
            const closeBtn = $({
                tag: 'button',
                text: 'Close',
                style: {
                    padding: '10px 28px',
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
            });
            footerContainerRef.appendChild(closeBtn);
            
            return footerContainerRef;
        };

        // Display "No Comments" message
        const displayNoComments = () => {
            commentsBody.innerHTML = '';
            commentsBody.appendChild($({
                tag: 'div',
                style: { 
                    textAlign: 'center', 
                    padding: '80px 20px', 
                    color: '#94a3b8',
                    fontFamily: 'Inter, sans-serif',
                    backgroundColor: '#ffffff',
                    borderRadius: '16px',
                    width: '100%',
                    maxWidth: '21cm',
                    margin: '0 auto',
                    boxShadow: '0 4px 24px rgba(0, 0, 0, 0.15)',
                    minHeight: '29.7cm',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center'
                },
                child: [
                    $({ 
                        tag: 'i', 
                        att: { className: 'fas fa-comments' }, 
                        style: { fontSize: '64px', color: '#cbd5e1', marginBottom: '20px', display: 'block' } 
                    }),
                    $({ 
                        tag: 'div', 
                        text: 'No Comments Available',
                        style: { fontSize: '20px', fontWeight: '600', color: '#475569' }
                    }),
                    $({ 
                        tag: 'div', 
                        text: 'Evaluators have not yet provided feedback on this submission.',
                        style: { fontSize: '14px', color: '#94a3b8', marginTop: '8px', maxWidth: '400px' }
                    })
                ]
            }));
            updateFooterWithPrintButton();
        };

        // Display comments in A4 canvas using the Print component
        const displayCommentsInCanvas = (data) => {
            commentsBody.innerHTML = '';

            if (!data || data.length === 0) {
                displayNoComments();
                return;
            }

            // Prepare review data for the Print component
            const reviewData = data.map(comment => {
                const cleanComment = {
                    evaluator_name: comment.evalName || 'Evaluator'
                };
                
                if (comment.title) cleanComment.title = cleanText(comment.title);
                if (comment.intro) cleanComment.intro = cleanText(comment.intro);
                if (comment.abstract) cleanComment.abstract = cleanText(comment.abstract);
                if (comment.objective) cleanComment.objective = cleanText(comment.objective);
                if (comment.methodology) cleanComment.methodology = cleanText(comment.methodology);
                if (comment.results) cleanComment.results = cleanText(comment.results);
                if (comment.recommendation) cleanComment.recommendation = cleanText(comment.recommendation);
                if (comment.literature) cleanComment.literature = cleanText(comment.literature);
                if (comment.other) cleanComment.other = cleanText(comment.other);
                
                return cleanComment;
            });

            const docTitle = doc.title || doc.doc_title || 'Document';

            // Create the Print component
            const printComponent = Print({
                doc_title: docTitle,
                review: reviewData,
                category: doc.category || 'N/A',
                campus: doc.campus || 'N/A',
                author: doc.author || 'N/A',
                all: true,
                getHandler: (el) => {
                    printContainerRef = el;
                }
            });

            commentsBody.appendChild(printComponent);
            
            // Update footer with print button
            updateFooterWithPrintButton();
        };

        // Display rejection reason
        const displayRejectionReason = (data) => {
            commentsBody.innerHTML = '';

            const container = $({
                tag: 'div',
                style: {
                    width: '21cm',
                    minHeight: '29.7cm',
                    backgroundColor: '#ffffff',
                    borderRadius: '8px',
                    padding: '4cm 1.5cm 4cm 1.5cm',
                    margin: '0 auto',
                    boxShadow: '0 4px 24px rgba(0, 0, 0, 0.15)',
                    position: 'relative',
                    overflow: 'hidden'
                },
                child: [
                    $({
                        tag: 'div',
                        style: {
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            zIndex: 1,
                            pointerEvents: 'none',
                            overflow: 'hidden'
                        },
                        child: [
                            $({
                                tag: 'img',
                                att: {
                                    src: '/client/images/header.png',
                                    alt: 'Background'
                                },
                                style: {
                                    width: '100%',
                                    height: '100%',
                                    objectFit: 'cover',
                                    objectPosition: 'center center',
                                    display: 'block'
                                }
                            })
                        ]
                    }),
                    $({
                        tag: 'div',
                        style: {
                            position: 'relative',
                            zIndex: 2,
                            padding: '0'
                        },
                        child: [
                            $({
                                tag: 'div',
                                style: {
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '14px',
                                    marginBottom: '20px',
                                    padding: '16px 20px',
                                    backgroundColor: '#FEF3E2',
                                    borderRadius: '12px',
                                    borderLeft: '4px solid #FF9800'
                                },
                                child: [
                                    $({ 
                                        tag: 'i', 
                                        att: { className: 'fas fa-exclamation-triangle' }, 
                                        style: { color: '#E65100', fontSize: '22px' } 
                                    }),
                                    $({ 
                                        tag: 'span', 
                                        text: 'This document has been rejected', 
                                        style: { color: '#E65100', fontWeight: '600', fontSize: '15px' } 
                                    })
                                ]
                            }),
                            $({
                                tag: 'div',
                                style: {
                                    backgroundColor: '#f8f9fa',
                                    borderRadius: '12px',
                                    padding: '20px 24px',
                                    border: '1px solid #e8ecf0'
                                },
                                child: [
                                    $({
                                        tag: 'div',
                                        style: {
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '10px',
                                            marginBottom: '12px',
                                            paddingBottom: '10px',
                                            borderBottom: '1px solid #e8ecf0'
                                        },
                                        child: [
                                            $({ 
                                                tag: 'i', 
                                                att: { className: 'fas fa-times-circle' }, 
                                                style: { color: '#dc3545', fontSize: '18px' } 
                                            }),
                                            $({ 
                                                tag: 'span', 
                                                text: 'Rejection Reason', 
                                                style: { color: '#dc3545', fontWeight: '600', fontSize: '14px' } 
                                            })
                                        ]
                                    }),
                                    $({
                                        tag: 'div',
                                        style: {
                                            color: '#334155',
                                            fontSize: '14px',
                                            lineHeight: '1.7',
                                            whiteSpace: 'pre-wrap',
                                            padding: '8px 4px'
                                        },
                                        text: cleanText(data.reason) || 'No reason provided'
                                    })
                                ]
                            }),
                            data.date ? $({
                                tag: 'div',
                                style: {
                                    display: 'flex',
                                    gap: '20px',
                                    fontSize: '13px',
                                    color: '#94a3b8',
                                    padding: '12px 4px 0 4px'
                                },
                                child: [
                                    $({
                                        tag: 'span',
                                        child: [
                                            $({ tag: 'strong', text: 'Date: ', style: { color: '#64748b' } }),
                                            $({ tag: 'span', text: new Date(data.date).toLocaleString() })
                                        ]
                                    })
                                ]
                            }) : null
                        ]
                    })
                ]
            });

            commentsBody.appendChild(container);
            // No print button for rejected documents
            updateFooterWithPrintButton();
        };

        // Load comments from API - FIXED to properly handle status
        const loadComments = async () => {
            try {
                const form = new FormData();
                form.append('commentRequest', 'true');
                form.append('docId', doc.id || doc.docId);

                const response = await fetch('/uploadFacultyDocs', {
                    method: 'POST',
                    body: form
                });

                if (response.ok) {
                    const data = await response.json();
                    
                    // Check if there are comments
                    if (data && data.length > 0) {
                        commentsData = data;
                        isRejected = false;
                        displayCommentsInCanvas(data);
                    } else {
                        // No comments found - show empty state
                        commentsData = [];
                        isRejected = false;
                        displayNoComments();
                    }
                } else {
                    throw new Error('Failed to load comments');
                }
            } catch (error) {
                console.error('Error loading comments:', error);
                commentsBody.innerHTML = '';
                commentsBody.appendChild($({
                    tag: 'div',
                    style: { 
                        textAlign: 'center', 
                        padding: '60px 20px', 
                        color: '#dc3545',
                        fontFamily: 'Inter, sans-serif',
                        backgroundColor: '#ffffff',
                        borderRadius: '16px',
                        width: '100%',
                        maxWidth: '21cm',
                        margin: '0 auto'
                    },
                    child: [
                        $({ 
                            tag: 'i', 
                            att: { className: 'fas fa-exclamation-triangle' }, 
                            style: { fontSize: '48px', color: '#dc3545', marginBottom: '16px', display: 'block' } 
                        }),
                        $({ 
                            tag: 'div', 
                            text: 'Error loading comments',
                            style: { fontSize: '16px', fontWeight: '500' }
                        }),
                        $({ 
                            tag: 'div', 
                            text: error.message || 'Please try again later.',
                            style: { fontSize: '13px', color: '#6c757d', marginTop: '8px' }
                        })
                    ]
                }));
                updateFooterWithPrintButton();
            }
        };

        // Check document status - FIXED to only check rejection for rejected docs
        const checkDocumentStatus = async () => {
            // First check if document status is already known from the doc object
            const docStatus = (doc.status || '').toLowerCase();
            
            // If document is accepted, skip rejection check and load comments directly
            if (docStatus === 'accepted' || docStatus === 'accepted proposal' || docStatus === 'accepted paper') {
                console.log('Document is accepted, loading comments directly...');
                loadComments();
                return;
            }
            
            // Only check rejection for non-accepted documents
            try {
                const form = new FormData();
                form.append('rejectedComments', 'true');
                form.append('docId', doc.id || doc.docId);

                const response = await fetch('/uploadFacultyDocs', {
                    method: 'POST',
                    body: form
                });

                if (response.ok) {
                    const data = await response.json();
                    if (data.status) {
                        // Document is rejected - show rejection reason
                        isRejected = true;
                        displayRejectionReason(data);
                        return;
                    }
                }
            } catch (error) {
                console.error('Error checking rejection status:', error);
            }

            // Not rejected - load comments
            loadComments();
        };

        // Create and open the modal
        modalInstance = CustomModal({
            title: isRejected ? 'Rejection Reason' : (doc.title || doc.doc_title || 'Review Comments'),
            content: buildContent,
            footer: buildFooter,
            size: 'full',
            onClose: () => {
                commentsData = [];
                isRejected = false;
                modalInstance = null;
            }
        });

        // Load data after modal is open
        setTimeout(() => {
            checkDocumentStatus();
        }, 100);
    };

    const createTableRow = (doc) => {
        const row = $({ tag: 'tr', style: { borderBottom: '1px solid rgba(255,255,255,0.1)' } })
        let status = doc.status || 'pending'
        if (status === 'NULL' || status === '' || status === null) {
            status = 'pending'
        }

        const createFileList = () => {
            const container = $({
                tag: 'div',
                style: {
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px'
                }
            })

            const createFileRow = (label, fileUrl, fileType, iconColor) => {
                if (!fileUrl || fileUrl === '—' || fileUrl === null || fileUrl === '') return null

                const row = $({
                    tag: 'div',
                    style: {
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        fontSize: '12px'
                    }
                })

                row.appendChild($({
                    tag: 'span',
                    text: label + ':',
                    style: {
                        minWidth: '100px',
                        color: '#000000',
                        fontWeight: '500'
                    }
                }))

                let fileElement
                if (fileUrl.includes('drive.google.com')) {
                    fileElement = $({
                        tag: 'a',
                        att: { href: '#', title: 'View file' },
                        style: {
                            color: iconColor,
                            textDecoration: 'none',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            cursor: 'pointer'
                        },
                        child: [
                            $({ tag: 'i', att: { className: 'fab fa-google-drive' }, style: { fontSize: '14px' } }),
                            $({ tag: 'span', text: 'View', style: { fontSize: '12px' } })
                        ],
                        event: {
                            type: 'click',
                            method: (e) => {
                                e.preventDefault()
                                e.stopPropagation()
                                viewFileInModal(fileUrl, fileType)
                            }
                        }
                    })
                } else {
                    fileElement = $({
                        tag: 'a',
                        att: { href: '#', title: 'View file' },
                        style: {
                            color: iconColor,
                            textDecoration: 'none',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            cursor: 'pointer'
                        },
                        child: [
                            $({ tag: 'i', att: { className: 'fas fa-file-pdf' }, style: { fontSize: '14px' } }),
                            $({ tag: 'span', text: 'View', style: { fontSize: '12px' } })
                        ],
                        event: {
                            type: 'click',
                            method: (e) => {
                                e.preventDefault()
                                e.stopPropagation()
                                viewFileInModal(fileUrl, fileType)
                            }
                        }
                    })
                }

                row.appendChild(fileElement)
                return row
            }

            const eventName = doc.eventName || ''
            const isSymposium = eventName.toLowerCase().includes('symposium')
            const isInHouse = eventName.toLowerCase().includes('in-house') ||
                eventName.toLowerCase().includes('in house') ||
                eventName.toLowerCase().includes('inhouse')

            const researchRow = createFileRow('Research', doc.researchFile || doc.drive_view_url, 'research', '#2196F3')
            if (researchRow) container.appendChild(researchRow)

            const endorsementRow = createFileRow('Endorsement', doc.endorsementFile, 'endorsement', '#ff9800')
            if (endorsementRow) container.appendChild(endorsementRow)

            if (isSymposium) {
                const titleCertificateRow = createFileRow('Title Certificate', doc.title_certificate_view_url, 'title_certificate', '#E91E63')
                if (titleCertificateRow) container.appendChild(titleCertificateRow)

                const localProgramRow = createFileRow('Local Program', doc.local_program_file_view_url, 'program', '#4caf50')
                if (localProgramRow) container.appendChild(localProgramRow)

                const localCertificateRow = createFileRow('Local Certificate', doc.local_certificate_file_view_url, 'certificate', '#9C27B0')
                if (localCertificateRow) container.appendChild(localCertificateRow)

            } else if (isInHouse) {
                const programRow = createFileRow('Program', doc.programFile || doc.program_drive_view_url, 'program', '#4caf50')
                if (programRow) container.appendChild(programRow)

                const certificateRow = createFileRow('Certificate', doc.certificateFile || doc.certificate_drive_view_url, 'certificate', '#9C27B0')
                if (certificateRow) container.appendChild(certificateRow)

            } else {
                const programRow = createFileRow('Program', doc.programFile || doc.program_drive_view_url, 'program', '#4caf50')
                if (programRow) container.appendChild(programRow)

                const certificateRow = createFileRow('Certificate', doc.certificateFile || doc.certificate_drive_view_url, 'certificate', '#9C27B0')
                if (certificateRow) container.appendChild(certificateRow)

                const titleCertificateRow = createFileRow('Title Certificate', doc.title_certificate_view_url, 'title_certificate', '#E91E63')
                if (titleCertificateRow) container.appendChild(titleCertificateRow)
            }

            if (container.children.length === 0) {
                container.appendChild($({
                    tag: 'span',
                    text: '—',
                    style: { color: '#666' }
                }))
            }

            return container
        }

        const reviseButton = createReviseButton(doc)
        const actionButtons = createActionButtons(doc, !!reviseButton)

        const actionsCell = $({
            tag: 'td',
            style: { padding: '16px 12px', verticalAlign: 'middle', textAlign: 'center' }
        })

        const buttonContainer = $({
            tag: 'div',
            style: { display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center' }
        })

        if (reviseButton) {
            buttonContainer.appendChild(reviseButton)
        }
        buttonContainer.appendChild(actionButtons)
        actionsCell.appendChild(buttonContainer)

        let titleDisplay

        const isTitleChanged = parseInt(doc.title_changed) === 1

        if (isTitleChanged && doc.final_symposium_title) {
            titleDisplay = $({
                tag: 'div',
                style: { display: 'flex', flexDirection: 'column', gap: '4px' },
                child: [
                    $({
                        tag: 'div',
                        style: {
                            color: '#94a3b8',
                            fontSize: '11px',
                            textDecoration: 'line-through',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                        },
                        child: [
                            $({ tag: 'span', text: doc.original_title || '—' }),
                            $({
                                tag: 'span',
                                text: '(Original)',
                                style: {
                                    color: '#94a3b8',
                                    fontSize: '9px',
                                    fontStyle: 'italic'
                                }
                            })
                        ]
                    }),
                    $({
                        tag: 'div',
                        style: {
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            flexWrap: 'wrap'
                        },
                        child: [
                            $({
                                tag: 'span',
                                text: doc.title || '—',
                                style: {
                                    color: '#1976D2',
                                    fontSize: '14px',
                                    fontWeight: '600'
                                }
                            }),
                            // ===== CHANGE FLAG BADGE =====
                            $({
                                tag: 'span',
                                style: {
                                    backgroundColor: '#FFF3E0',
                                    color: '#E65100',
                                    padding: '2px 10px',
                                    borderRadius: '12px',
                                    fontSize: '10px',
                                    fontWeight: '700',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    border: '1px solid #FFCC80',
                                    letterSpacing: '0.3px',
                                    textTransform: 'uppercase'
                                },
                                child: [
                                    $({
                                        tag: 'i',
                                        att: { className: 'fas fa-pen' },
                                        style: { fontSize: '9px' }
                                    }),
                                    $({ tag: 'span', text: 'Title Changed' })
                                ],
                                att: { title: 'This title was changed from the original In-House Review title' }
                            })
                        ]
                    })
                ]
            })
        } else {
            // No title change - display normally
            titleDisplay = $({
                tag: 'div',
                style: { display: 'flex', alignItems: 'center', gap: '6px' },
                child: [
                    $({ tag: 'span', text: doc.title || '—' })
                ]
            })
        }

        const cells = [
            doc.eventName || '—',
            getStatusBadge(status),
            titleDisplay,
            doc.category || '—',
            doc.presenter || '—',
            doc.author || '—',
            (doc.coAuthors || []).join(', ') || '—',
            createFileList(),
            actionsCell
        ]

        cells.forEach((content, index) => {
            const td = $({
                tag: 'td',
                style: {
                    padding: '16px 16px',
                    color: '#334155',
                    fontSize: '14px',
                    verticalAlign: 'middle',
                    fontWeight: index === 2 ? '500' : '400'
                }
            })

            if (typeof content === 'object' && content.tagName) {
                td.appendChild(content)
            } else {
                td.innerText = content
            }

            row.appendChild(td)
        })

        return row
    }

    const createReviseButton = (doc) => {
        const currentStatus = (doc.status || '').toLowerCase()

        // Show revise button only for revision_pending or revision_rejected
        const showRevise = currentStatus === 'revision_pending' || currentStatus === 'revision_rejected'

        if (!showRevise) return null

        const reviseBtn = $({
            tag: 'button',
            att: { className: 'action-btn revise-btn', title: 'Submit Revised Paper/Proposal' },
            style: {
                background: '#9C27B0',
                border: 'none',
                borderRadius: '6px',
                padding: '6px 10px',
                cursor: 'pointer',
                transition: 'all 0.2s'
            },
            child: [
                $({ tag: 'i', att: { className: 'fas fa-upload' }, style: { color: 'white', fontSize: '14px' } }),
                $({ tag: 'span', text: 'Update Revision', style: { marginLeft: '6px', fontSize: '11px', color: 'white', fontWeight: 'bold' } })
            ],
            event: {
                type: 'click',
                method: (e) => {
                    e.stopPropagation()
                    openRevisionModal(doc)
                }
            }
        })

        return reviseBtn
    }

    // Open Revision Modal
    const openRevisionModal = async (doc) => {
        let fileInput, fileNameDisplay, fileError
        let selectedFile = null

        // Build the content for the modal
        const buildContent = () => {
            const container = $({
                tag: 'div',
                style: {
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '20px'
                }
            })

            const titleField = $({ tag: 'div', style: { marginBottom: '0px' } });
            titleField.appendChild($({
                tag: 'label',
                text: 'Research/Extension Title',
                style: { display: 'block', color: '#bbb', marginBottom: '8px', fontSize: '13px', fontWeight: '500' }
            }));

            const titleInput = $({
                tag: 'input',
                att: { type: 'text', value: doc.title || '', disabled: true },
                style: {
                    width: '100%',
                    padding: '12px 14px',
                    backgroundColor: '#2a2a2a',
                    border: '1px solid #444',
                    borderRadius: '8px',
                    color: '#aaa',
                    fontSize: '14px',
                    cursor: 'not-allowed'
                }
            })
            titleField.appendChild(titleInput)
            container.appendChild(titleField)

            // File upload section
            const fileSection = $({
                tag: 'div',
                style: {
                    backgroundColor: '#2a2a2a',
                    borderRadius: '12px',
                    padding: '20px',
                    marginBottom: '0px'
                }
            })

            fileSection.appendChild($({
                tag: 'div',
                style: { fontSize: '12px', color: '#9C27B0', marginBottom: '16px', fontWeight: '500', textTransform: 'uppercase', letterSpacing: '0.5px' },
                text: 'REVISED DOCUMENT'
            }))

            // File upload area
            const uploadArea = $({
                tag: 'div',
                style: {
                    border: '2px dashed #9C27B0',
                    borderRadius: '10px',
                    padding: '30px 20px',
                    textAlign: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    backgroundColor: 'rgba(156, 39, 176, 0.05)'
                },
                event: {
                    type: 'click',
                    method: () => fileInput.click(),
                    type2: 'mouseenter',
                    method2: (e) => {
                        e.currentTarget.style.backgroundColor = 'rgba(156, 39, 176, 0.1)';
                        e.currentTarget.style.borderColor = '#9C27B0';
                    },
                    type3: 'mouseleave',
                    method3: (e) => {
                        e.currentTarget.style.backgroundColor = 'rgba(156, 39, 176, 0.05)';
                        e.currentTarget.style.borderColor = '#9C27B0';
                    }
                }
            })

            uploadArea.appendChild($({
                tag: 'i',
                att: { className: 'fas fa-cloud-upload-alt' },
                style: { fontSize: '40px', color: '#9C27B0', marginBottom: '12px', display: 'block' }
            }))

            uploadArea.appendChild($({
                tag: 'div',
                text: 'Click to upload revised document',
                style: { color: '#9C27B0', fontSize: '14px', fontWeight: '500', marginBottom: '6px' }
            }))

            uploadArea.appendChild($({
                tag: 'div',
                text: 'PDF only (Max 10MB)',
                style: { color: '#888', fontSize: '12px' }
            }))

            fileNameDisplay = $({
                tag: 'div',
                style: { marginTop: '12px', fontSize: '12px', color: '#4caf50', textAlign: 'center' }
            })

            fileError = $({
                tag: 'div',
                style: { marginTop: '8px', fontSize: '12px', color: '#f44336', textAlign: 'center' }
            })

            fileInput = $({
                tag: 'input',
                att: { type: 'file', accept: '.pdf,application/pdf', style: 'display: none' },
                event: {
                    type: 'change',
                    method: (e) => {
                        const file = e.target.files[0];
                        if (file) {
                            if (file.type !== 'application/pdf') {
                                fileError.innerText = 'Please select a valid PDF file';
                                fileNameDisplay.innerText = '';
                                fileInput.value = '';
                                selectedFile = null;
                            } else if (file.size > 10 * 1024 * 1024) {
                                fileError.innerText = 'File size exceeds 10MB limit';
                                fileNameDisplay.innerText = '';
                                fileInput.value = '';
                                selectedFile = null;
                            } else {
                                fileError.innerText = '';
                                fileNameDisplay.innerText = `✓ Selected: ${file.name}`;
                                selectedFile = file;
                            }
                        }
                    }
                }
            })

            fileSection.appendChild(uploadArea);
            fileSection.appendChild(fileNameDisplay);
            fileSection.appendChild(fileError);
            fileSection.appendChild(fileInput);
            container.appendChild(fileSection);

            // Info notice
            const infoNotice = $({
                tag: 'div',
                style: {
                    padding: '14px',
                    backgroundColor: 'rgba(156, 39, 176, 0.08)',
                    borderRadius: '10px',
                    borderLeft: '4px solid #9C27B0',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '12px'
                },
                child: [
                    $({ tag: 'i', att: { className: 'fas fa-info-circle' }, style: { color: '#9C27B0', fontSize: '16px', marginTop: '2px' } }),
                    $({
                        tag: 'div',
                        style: { flex: 1 },
                        child: [
                            $({
                                tag: 'div',
                                text: 'Revision Guidelines:',
                                style: { color: '#9C27B0', fontSize: '12px', fontWeight: '600', marginBottom: '4px' }
                            }),
                            $({
                                tag: 'div',
                                text: 'Please upload your revised research document where evaluator comments and suggestions are applied. The original document will remain along with the new version with revised tag.',
                                style: { color: '#bbb', fontSize: '12px', lineHeight: '1.4' }
                            })
                        ]
                    })
                ]
            })
            container.appendChild(infoNotice);

            return container
        }

        // Build the footer with action buttons
        const buildFooter = ({ closeModal }) => {
            const footerContainer = $({
                tag: 'div',
                style: {
                    display: 'flex',
                    gap: '12px',
                    justifyContent: 'flex-end',
                    width: '100%'
                }
            })

            const cancelBtn = $({
                tag: 'button',
                text: 'Cancel',
                style: {
                    padding: '10px 24px',
                    backgroundColor: '#444',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#fff',
                    cursor: 'pointer',
                    fontSize: '14px',
                    fontWeight: '500',
                    transition: 'all 0.2s ease'
                },
                event: {
                    type: 'click',
                    method: () => closeModal(),
                    type2: 'mouseenter',
                    method2: (e) => { e.currentTarget.style.backgroundColor = '#555'; },
                    type3: 'mouseleave',
                    method3: (e) => { e.currentTarget.style.backgroundColor = '#444'; }
                }
            })

            const submitBtn = $({
                tag: 'button',
                text: 'Submit Revision',
                style: {
                    padding: '10px 28px',
                    backgroundColor: '#9C27B0',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#fff',
                    cursor: 'pointer',
                    fontSize: '14px',
                    fontWeight: '500',
                    transition: 'all 0.2s ease'
                },
                event: {
                    type: 'click',
                    method: async () => {
                        if (!selectedFile) {
                            AlertModal({
                                title: 'File Required',
                                message: 'Please select the revised research file (PDF)'
                            });
                            return;
                        }

                        if (selectedFile.type !== 'application/pdf') {
                            AlertModal({
                                title: 'Invalid File',
                                message: 'Research file must be a valid PDF file'
                            });
                            return;
                        }

                        if (selectedFile.size > 10 * 1024 * 1024) {
                            AlertModal({
                                title: 'File Too Large',
                                message: 'File size exceeds 10MB limit'
                            });
                            return;
                        }

                        // Show loading modal
                        const loadingModal = LoadingModal({
                            title: 'Submitting Revision',
                            message: 'Please wait while we submit your revision...'
                        });
                        const localFileCategories = [
                            { name: 'programFile', files: formData.programFile },
                            { name: 'certificateFile', files: formData.certificateFile },
                        ]
                        if (isInHouse || isSymposium) {
                            localFileCategories.forEach(cat => {
                                if (cat.files && cat.files.length > 0) {
                                    cat.files.forEach(file => {
                                        form.append(cat.name, file)
                                    })
                                }
                            })
                        }
                        const formData = new FormData();
                        formData.append('submitRevision', 'true');
                        formData.append('original_research_id', doc.id);
                        formData.append('original_title', doc.title);
                        formData.append('researchDoc', selectedFile);

                        try {
                            const response = await fetch('/uploadFacultyDocs', {
                                method: 'POST',
                                body: formData
                            });

                            const result = await response.json();

                            if (loadingModal && loadingModal.closeModal) {
                                loadingModal.closeModal();
                            }
                            if (result.status) {
                                AlertModal({
                                    title: 'Success',
                                    message: result.message || 'Revision submitted successfully!',
                                    onClose: () => {
                                        closeModal();
                                        if (window.refreshDocumentsTable) {
                                            window.refreshDocumentsTable();
                                        }
                                    }
                                });
                            } else {
                                AlertModal({
                                    title: 'Submission Failed',
                                    message: 'Failed to submit revision: ' + result.message
                                });
                            }
                        } catch (error) {
                            if (loadingModal && loadingModal.closeModal) {
                                loadingModal.closeModal();
                            }
                            console.error('Revision submission error:', error);
                            AlertModal({
                                title: 'Error',
                                message: 'Error submitting revision: ' + error.message
                            });
                        }
                    }
                }
            })

            //hover effect for submit button
            submitBtn.addEventListener('mouseenter', () => { submitBtn.style.backgroundColor = '#7B1FA2'; })
            submitBtn.addEventListener('mouseleave', () => { submitBtn.style.backgroundColor = '#9C27B0'; })

            footerContainer.appendChild(cancelBtn);
            footerContainer.appendChild(submitBtn);

            return footerContainer;
        }

        // Create and open the modal
        CustomModal({
            title: 'Submit Revised Paper/Proposal', content: buildContent,
            footer: buildFooter, size: 'small', onClose: () => {
                if (fileInput) fileInput.value = '';
                selectedFile = null
            }
        });
    }

    // View file in modal (for research, program, endorsement files)
    const viewFileInModal = (fileUrl, fileType = 'research') => {
        const typeNames = {
            research: 'Research Document',
            program: 'Program File',
            endorsement: 'Endorsement Letter',
            certificate: 'Certificate File',
            title_certificate: 'Title Change Certificate'
        }
        const displayName = typeNames[fileType] || 'Document'

        // Determine accent color
        const accentColors = {
            research: '#2196F3',
            program: '#4caf50',
            endorsement: '#ff9800',
            certificate: '#9C27B0',
            title_certificate: '#E91E63'
        }
        const accentColor = accentColors[fileType] || '#2196F3'

        FileViewerModal(fileUrl, displayName, accentColor, { showOpenDrive: true })
    }

    const editDocument = async (doc) => {
        // Check if this is a symposium document
        const isSymposium = doc.eventName && doc.eventName.toLowerCase().includes('symposium');
        const isInHouse = doc.eventName && (
            doc.eventName.toLowerCase().includes('in-house') ||
            doc.eventName.toLowerCase().includes('in house')
        );
        
        // Check if this is a local in-house document
        const isLocalInhouse = doc.local_inhouse == 1;
        
        // Map document data for the edit modal
        const existingData = {
            id: doc.id,
            paper_trail_no: doc.paper_trail_no || '',
            docId: doc.id,
            endorsement_id: doc.endorsement_id,
            paper_trail_no: doc.paper_trail_no,
            title: doc.title || '',
            original_title: doc.original_title || '',
            author: doc.author || '',
            presenter: doc.presenter || '',
            category: doc.category || '',
            center: doc.center || '',
            campus: doc.campus || '',
            coAuthors: doc.coAuthors || [],
            status: doc.status || 'pending',
            date_started: doc.date_started || '',
            date_completed: doc.date_completed || '',
            researchFile: doc.researchFile || doc.drive_view_url || null,
            endorsementFile: doc.endorsementFile || null,
            programFile: doc.programFile || doc.program_drive_view_url || null,
            certificateFile: doc.certificateFile || doc.certificate_drive_view_url || null,
            title_certificate_view_url: doc.title_certificate_view_url || null,
            drive_file_id: doc.drive_file_id || null,
            drive_view_url: doc.drive_view_url || null,
            program_drive_view_url: doc.program_drive_view_url || null,
            certificate_drive_view_url: doc.certificate_drive_view_url || null,
            eventName: doc.eventName || '',
            event_id: doc.event_id,
            local_inhouse: doc.local_inhouse || 0,
            local_eventname: doc.local_eventname || null,
            local_program_file_view_url: doc.local_program_file_view_url || null,
            local_certificate_file_view_url: doc.local_certificate_file_view_url || null,
            title_changed: doc.title_changed || 0,
            final_symposium_title: doc.final_symposium_title || '',
            presentation_type: doc.presentation_type || (isLocalInhouse ? 'local' : 'university'),
        };

        // For symposium documents with title change
        if (isSymposium) {
            if (doc.final_symposium_title && doc.title_changed == 1) {
                existingData.final_symposium_title = doc.final_symposium_title;
                existingData.title_changed = 1;
            }
        }

        // For local in-house documents, get the local_inhouse data
        if (isLocalInhouse) {
            try {
                const form = new FormData();
                form.append('getLocalInhouse', 'true');
                form.append('research_id', doc.id);

                const response = await fetch('/uploadFacultyDocs', {
                    method: 'POST',
                    body: form
                });

                if (response.ok) {
                    const data = await response.json();
                    if (data.status && data.data) {
                        existingData.local_eventname = data.data.local_eventname || '';
                        existingData.local_title = data.data.document_title || doc.original_title || '';
                        existingData.local_campus = data.data.campus || doc.campus || '';
                        existingData.local_category = data.data.category || doc.category || '';
                        existingData.local_center = data.data.center || doc.center || '';
                        existingData.local_author = data.data.main_author || doc.author || '';
                        existingData.local_coAuthors = data.data.co_authors || doc.coAuthors || [];
                        existingData.local_inhouse_id = data.data.id || null;
                        existingData.local_program_file_view_url = data.data.program_file_view_url || null;
                        existingData.local_certificate_file_view_url = data.data.certificate_file_view_url || null;
                    }
                }
            } catch (e) {
                console.error('Error fetching local in-house data:', e);
            }
        }

        // Open the appropriate edit modal
        if (isSymposium) {
            // Use EditSymposiumModal for symposium documents
            const editModal = EditSymposiumModal({
                eventName: doc.eventName || '',
                eventId: doc.event_id || null,
                existingData: existingData,
                onSuccess: () => {
                    if (window.refreshDocumentsTable) {
                        window.refreshDocumentsTable();
                    }
                },
                onClose: () => {
                    // Optional: handle modal close
                }
            });
            document.body.appendChild(editModal);
        } else {
            // Use the regular ResearchEditModal for other documents
            ResearchEditModal.open(existingData, () => {
                if (window.refreshDocumentsTable) {
                    window.refreshDocumentsTable();
                }
            });
        }
    };

    const deleteDocument = (doc) => {
        DeleteConfirmModal('Delete Document', `Are you sure you want to delete "${doc.title}"? This action cannot be undone.`).then(async (confirmed) => {
            if (confirmed) {
                let loading = null
                try {
                    loading = Waiting()
                    document.body.appendChild(loading)

                    await new Promise(resolve => setTimeout(resolve, 50))

                    const form = new FormData()
                    form.append('deleteEndorsement', 'true')
                    form.append('docId', doc.endorsement_id || doc.id)

                    const response = await fetch('/uploadFacultyDocs', {
                        method: 'POST',
                        body: form
                    })

                    const result = await response.json()

                    if (loading && loading.remove) {
                        loading.remove()
                    }

                    if (result.status) {
                        const rows = documentsTable.querySelectorAll('tr')
                        for (let i = 1; i < rows.length; i++) {
                            if (rows[i].cells[2]?.innerText === doc.title) {
                                rows[i].remove()
                                break
                            }
                        }
                        refreshStats()

                        // FIX: Use AlertModal instead of ConfirmationAlert for success message
                        AlertModal({
                            title: 'Success',
                            message: result.message || 'Document deleted successfully',
                            onClose: () => {
                                if (window.refreshDocumentsTable) {
                                    window.refreshDocumentsTable()
                                }
                            }
                        })
                    } else {
                        AlertModal({
                            title: 'Delete Failed',
                            message: result.message || 'Failed to delete document'
                        })
                    }
                } catch (error) {
                    console.error('Delete error:', error)
                    if (loading && loading.remove) {
                        loading.remove()
                    }
                    AlertModal({
                        title: 'Error',
                        message: 'Error deleting document: ' + error.message
                    })
                }
            }
        })
    }

    const LocalFilesUploadField = ({ label, fieldName, isEditMode = false, editData = null }) => {
        let fileInput, fileNameDisplay

        const container = $({
            tag: 'div',
            style: { marginBottom: '10px' }
        })

        // Update label to show optional for edit mode
        const labelText = isEditMode ? `${label} (Optional)` : `${label} *`;
        
        const labelEl = $({
            tag: 'label',
            text: labelText,
            style: { display: 'block', color: '#475569', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }
        })

        const uploadArea = $({
            tag: 'div',
            style: {
                border: '2px dashed #4caf50',
                borderRadius: '8px',
                padding: '30px 20px',
                textAlign: 'center',
                cursor: 'pointer',
                transition: 'all 0.2s',
                backgroundColor: 'rgba(76, 175, 80, 0.05)'
            },
            event: {
                type: 'click',
                method: () => fileInput.click()
            }
        })

        uploadArea.appendChild($({ tag: 'i', att: { className: 'fas fa-file-upload' }, style: { fontSize: '40px', color: '#4caf50', marginBottom: '12px', display: 'block' } }))
        uploadArea.appendChild($({ tag: 'div', text: isEditMode ? 'Select multiple PDF files (optional)' : 'Select multiple PDF files', style: { color: '#1a2a3a', fontSize: '15px', fontWeight: '500' } }))
        uploadArea.appendChild($({ tag: 'div', text: 'Only PDF files are allowed', style: { color: '#666', fontSize: '12px', marginTop: '6px' } }))

        fileNameDisplay = $({
            tag: 'div',
            style: { marginTop: '12px', fontSize: '13px', color: '#888', textAlign: 'left' }
        })

        // Display existing file if in edit mode
        if (isEditMode && editData) {
            let existingUrl = null;
            let existingName = null;

            if (fieldName === 'programFile') {
                existingUrl = editData.program_drive_view_url || editData.programFile;
                existingName = 'Program File';
            } else if (fieldName === 'certificateFile') {
                existingUrl = editData.certificate_drive_view_url || editData.certificateFile;
                existingName = 'Certificate File';
            }

            if (existingUrl && existingUrl !== '—' && existingUrl !== null && existingUrl !== '' && existingUrl !== 'null') {
                const existingFileContainer = $({
                    tag: 'div',
                    style: {
                        marginTop: '8px',
                        padding: '10px 14px',
                        backgroundColor: '#e3f2fd',
                        borderRadius: '8px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        border: '1px solid #bbdefb',
                        flexWrap: 'wrap'
                    },
                    child: [
                        $({
                            tag: 'i',
                            att: { className: 'fas fa-file-pdf' },
                            style: { color: '#1976D2', fontSize: '16px' }
                        }),
                        $({
                            tag: 'span',
                            text: `Existing: ${existingName}`,
                            style: { color: '#1a2a3a', fontSize: '12px', flex: 1 }
                        }),
                        $({
                            tag: 'a',
                            att: { href: existingUrl, target: '_blank', title: 'View existing file' },
                            style: {
                                color: '#1976D2',
                                textDecoration: 'none',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                                fontSize: '12px',
                                cursor: 'pointer',
                                padding: '4px 8px',
                                borderRadius: '4px',
                                backgroundColor: '#bbdefb'
                            },
                            child: [
                                $({ tag: 'i', att: { className: 'fas fa-eye' }, style: { fontSize: '12px' } }),
                                $({ tag: 'span', text: 'View' })
                            ]
                        }),
                        $({
                            tag: 'span',
                            text: '(Optional - Upload new to replace)',
                            style: { color: '#64748b', fontSize: '11px', fontStyle: 'italic' }
                        })
                    ]
                })
                fileNameDisplay.appendChild(existingFileContainer)
            }
        }

        fileInput = $({
            tag: 'input',
            att: { type: 'file', accept: '.pdf', multiple: true, style: 'display: none' },
            event: {
                type: 'change',
                method: (e) => {
                    const files = Array.from(e.target.files)
                    if (files.length > 0) {
                        const invalidFiles = files.filter(f => f.type !== 'application/pdf')
                        if (invalidFiles.length > 0) {
                            alert('All files must be PDF format.')
                            fileInput.value = ''
                            formData[fieldName] = []
                            fileNameDisplay.innerHTML = ''
                            return
                        }
                        formData[fieldName] = files
                        fileNameDisplay.innerHTML = ''
                        const fileListHtml = files.map(f =>
                            `<div style="margin-bottom: 4px; color: #4caf50;"><i class="fas fa-file-pdf"></i> ${f.name} (${(f.size / 1024).toFixed(1)} KB)</div>`
                        ).join('')
                        fileNameDisplay.innerHTML = fileListHtml
                    } else {
                        fileNameDisplay.innerHTML = ''
                        formData[fieldName] = []
                    }
                }
            }
        })

        container.appendChild(labelEl)
        container.appendChild(uploadArea)
        container.appendChild(fileNameDisplay)
        container.appendChild(fileInput)

        return container
    }

    // Open upload modal
    const openUploadModal = (isEdit = false, editData = null) => {
        let titleInput, categorySelect, centerSelect, authorInput, presenterInput, coAuthorInput, coAuthorList, campusSelect
        let eventSelect
        let programFileContainer
        let standardProgramFile
        let localFilesSection, localFilesTitle
        let isSymposiumMode = false
        let symposiumModalActive = false
        let modalContentBody

        formData = {
            eventName: isEdit ? editData?.eventName || '' : '',
            title: isEdit ? editData?.title || '' : '',
            campus: isEdit ? editData?.campus || '' : '',
            category: isEdit ? editData?.category || '' : '',
            center: isEdit ? editData?.center || '' : '',
            presenter: isEdit ? editData?.presenter || '' : '',
            author: isEdit ? editData?.author || '' : '',
            coAuthors: isEdit ? (Array.isArray(editData?.coAuthors) ? editData.coAuthors : JSON.parse(editData?.coAuthors || '[]')) : [],
            researchFile: null,
            programFile: null,
            endorsementFile: null,
            certificateFile: null
        }
        const existingFiles = {
            researchFile: isEdit ? editData?.researchFile || null : null,
            endorsementFile: isEdit ? editData?.endorsementFile || null : null,
            programFile: isEdit ? editData?.program_drive_view_url || null : null,
            certificateFile: isEdit ? editData?.certificate_drive_view_url || null : null,
        }
        const modal = $({
            tag: 'div',
            style: {
                position: 'fixed',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                backgroundColor: 'rgba(0,0,0,0.5)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 101,
                backdropFilter: 'blur(4px)',
                transition: 'all 0.3s ease'
            },
            elementHandler: (el) => { uploadModal = el }
        })

        const modalContent = $({
            tag: 'div',
            style: {
                backgroundColor: '#ffffff',
                borderRadius: '24px',
                width: '90%',
                maxWidth: '900px',
                maxHeight: '85vh',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                border: '1px solid #e8ecf0',
                transition: 'all 0.3s ease'
            }
        })

        // Header
        const header = $({
            tag: 'div',
            style: {
                padding: '20px 28px',
                borderBottom: '1px solid #e8ecf0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                position: 'sticky',
                top: 0,
                backgroundColor: '#ffffff',
                zIndex: 1
            },
            child: [
                $({
                    tag: 'h3',
                    text: isEdit ? 'Edit Entry' : 'Submit New Entry',
                    style: { color: '#1a2a3a', margin: 0, fontSize: '20px', fontWeight: '600' },
                    att: { id: 'modalTitle' }
                }),
                $({
                    tag: 'i',
                    att: { className: 'fas fa-times' },
                    style: { color: '#94a3b8', fontSize: '20px', cursor: 'pointer', transition: 'all 0.2s ease' },
                    event: {
                        type: 'click',
                        method: () => modal.remove(),
                        type2: 'mouseenter',
                        method2: (e) => { e.currentTarget.style.color = '#ef4444' },
                        type3: 'mouseleave',
                        method3: (e) => { e.currentTarget.style.color = '#94a3b8' }
                    }
                })
            ]
        })

        // Main content container that will be dynamically swapped
        const mainContentContainer = $({
            tag: 'div',
            style: {
                flex: 1,
                overflow: 'auto',
                transition: 'all 0.3s ease'
            }
        })

        // Normal Form Content
        const normalFormContent = createNormalFormContent()

        const symposiumPlaceholder = $({
            tag: 'div',
            style: { display: 'none', padding: '24px' },
            att: { id: 'symposiumPlaceholder' }
        })

        mainContentContainer.appendChild(normalFormContent)
        mainContentContainer.appendChild(symposiumPlaceholder)

        // Footer
        const footer = $({
            tag: 'div',
            style: {
                padding: '16px 28px',
                borderTop: '1px solid #e8ecf0',
                display: 'flex',
                gap: '12px',
                justifyContent: 'flex-end',
                flexShrink: 0,
                backgroundColor: '#ffffff'
            },
            att: { id: 'modalFooter' }
        })

        const cancelBtn = $({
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
                method: () => modal.remove(),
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
        })

        const submitBtn = $({
            tag: 'button',
            text: isEdit ? 'Submit Edited Entry' : 'Submit Entry',
            style: {
                padding: '10px 28px',
                backgroundColor: '#1976D2',
                border: 'none',
                borderRadius: '10px',
                color: '#fff',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '500',
                display: 'block',
                transition: 'all 0.2s ease'
            },
            att: { id: 'submitBtn' },
            event: {
                type2: 'mouseenter',
                method2: (e) => { e.currentTarget.style.backgroundColor = '#1565C0' },
                type3: 'mouseleave',
                method3: (e) => { e.currentTarget.style.backgroundColor = '#1976D2' }
            }
        })

        submitBtn.addEventListener('click', async () => {
            // Check if this is edit mode
            const isEditMode = isEdit || (editData && editData.id);
            
            // Validate required fields - ONLY for new submissions
            if (!isEditMode) {
                if (!formData.eventName) {
                    alert('Please select an event');
                    return;
                }
                if (!formData.title) {
                    alert('Please enter a research/extension title');
                    return;
                }
                if (!formData.campus) {
                    alert('Please select a campus');
                    return;
                }
                if (!formData.category) {
                    alert('Please select a category');
                    return;
                }
                if (!formData.center) {
                    alert('Please select a center');
                    return;
                }
                if (!formData.author) {
                    alert('Please enter main author');
                    return;
                }
                if (!formData.presenter) {
                    alert('Please enter presenter');
                    return;
                }
                if (!formData.researchFile) {
                    alert('Please upload the research file');
                    return;
                }
                if (!formData.endorsementFile) {
                    alert('Please upload the endorsement letter');
                    return;
                }

                // Check for In-House event - require program file only for new submissions
                const isInHouse = formData.eventName && formData.eventName.toLowerCase().includes('in-house');
                if (isInHouse && (!formData.programFile || formData.programFile.length === 0)) {
                    alert('Program file is required for In-House Review events');
                    return;
                }
            }

            // For edit mode, check if at least one field or file has been changed
            if (isEditMode) {
                let hasChanges = false;
                
                // Check if any text fields have changed
                const fieldsToCheck = ['title', 'author', 'presenter', 'category', 'center', 'campus'];
                fieldsToCheck.forEach(field => {
                    if (formData[field] && editData[field] && formData[field] !== editData[field]) {
                        hasChanges = true;
                    }
                });
                
                // Check if co-authors have changed
                if (JSON.stringify(formData.coAuthors) !== JSON.stringify(editData.coAuthors || [])) {
                    hasChanges = true;
                }
                
                // Check if any files have been uploaded
                if (formData.researchFile || formData.endorsementFile || 
                    (formData.programFile && formData.programFile.length > 0) ||
                    (formData.certificateFile && formData.certificateFile.length > 0)) {
                    hasChanges = true;
                }
                
                if (!hasChanges) {
                    alert('No changes detected. Please update at least one field or upload a new file.');
                    return;
                }
            }

            // Create FormData for submission
            const submitFormData = new FormData();
            
            // If editing, send edit flag and IDs
            if (isEditMode) {
                submitFormData.append('editResearch', 'true');
                submitFormData.append('docId', formData.docId || editData?.id || editData?.docId);
                submitFormData.append('endorsementId', formData.endorsementId || editData?.endorsement_id);
                
                // Check if this is a local in-house document
                if (editData?.local_inhouse == 1 || formData.local_inhouse == 1) {
                    submitFormData.append('isLocalInhouse', '1');
                    submitFormData.append('localInhouseId', formData.localInhouseId || editData?.local_inhouse_id || '');
                }
            } else {
                submitFormData.append('uploadResearch', 'true');
            }
            
            submitFormData.append('eventType', formData.eventName);
            submitFormData.append('title', formData.title);
            submitFormData.append('author', formData.author);
            submitFormData.append('category', formData.category);
            if (formData.center) {
                submitFormData.append('center', formData.center);
            }
            submitFormData.append('campus', formData.campus);
            submitFormData.append('coAuthor', JSON.stringify(formData.coAuthors));
            submitFormData.append('presenter', formData.presenter);

            // Append files only if they exist (for edits, only new files will be uploaded)
            if (formData.researchFile) {
                submitFormData.append('researchDoc', formData.researchFile);
            }
            if (formData.endorsementFile) {
                submitFormData.append('uploadedFileEndorsement', formData.endorsementFile);
            }

            // For In-House events, append program and certificate files if they exist
            const isInHouse = formData.eventName && formData.eventName.toLowerCase().includes('in-house');
            if (isInHouse) {
                if (formData.programFile && formData.programFile.length > 0) {
                    formData.programFile.forEach(file => {
                        submitFormData.append('programFile', file);
                    });
                }
                if (formData.certificateFile && formData.certificateFile.length > 0) {
                    formData.certificateFile.forEach(file => {
                        submitFormData.append('certificateFile', file);
                    });
                }
            }

            const loading = Waiting();
            if (loading && typeof loading === 'object' && loading.nodeType) {
                document.body.appendChild(loading);
            }

            try {
                const response = await fetch('/uploadFacultyDocs', {
                    method: 'POST',
                    body: submitFormData
                });

                const result = await response.json();

                // Remove loading
                if (loading && loading.remove) {
                    loading.remove();
                }

                if (result.status) {
                    // Close modal immediately
                    modal.remove();

                    // Show success message with ConfirmationAlert
                    const successModal = ConfirmationAlert(result.message || 'Document updated successfully!', () => {
                        if (window.refreshDocumentsTable && typeof window.refreshDocumentsTable === 'function') {
                            window.refreshDocumentsTable();
                        } else {
                            window.location.reload();
                        }
                    });
                    document.body.appendChild(successModal);

                    // Auto-refresh after 3 seconds
                    setTimeout(() => {
                        if (successModal && successModal.remove) {
                            try {
                                successModal.remove();
                            } catch (e) {
                                // Ignore errors
                            }
                        }
                        if (window.refreshDocumentsTable && typeof window.refreshDocumentsTable === 'function') {
                            window.refreshDocumentsTable();
                        } else {
                            window.location.reload();
                        }
                    }, 3000);
                } else {
                    const errorModal = ConfirmationAlert('Submission failed: ' + (result.message || 'Unknown error'));
                    document.body.appendChild(errorModal);
                }
            } catch (error) {
                if (loading && loading.remove) loading.remove();
                console.error('Submission error:', error);
                const errorModal = ConfirmationAlert('Error submitting form: ' + error.message);
                document.body.appendChild(errorModal);
            }
        });

        footer.appendChild(cancelBtn)
        footer.appendChild(submitBtn)

        modalContent.appendChild(header)
        modalContent.appendChild(mainContentContainer)
        modalContent.appendChild(footer)
        modal.appendChild(modalContent)
        document.body.appendChild(modal)

        function createNormalFormContent() {
            const container = $({ tag: 'div', style: { display: 'block' }, att: { id: 'normalFormContainer' } })

            // Form body
            const formBody = $({
                tag: 'div',
                style: { padding: '28px' }
            })

            // Event selection (full width) - Always visible
            const eventField = $({ tag: 'div', style: { marginBottom: '20px' } })
            eventField.appendChild($({
                tag: 'label',
                text: 'Event Name *',
                style: { display: 'block', color: '#475569', marginBottom: '8px', fontSize: '13px', fontWeight: '600' }
            }))
            eventSelect = $({
                tag: 'select',
                style: {
                    width: '100%',
                    padding: '10px 12px',
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e8ecf0',
                    borderRadius: '10px',
                    color: '#1a2a3a',
                    fontSize: '14px',
                    transition: 'all 0.2s ease'
                },
                event: {
                    type: 'mouseenter',
                    method: (e) => {
                        e.currentTarget.style.borderColor = '#cbd5e1';
                        e.currentTarget.style.backgroundColor = '#f1f5f9';
                    },
                    type2: 'mouseleave',
                    method2: (e) => {
                        e.currentTarget.style.borderColor = '#e8ecf0';
                        e.currentTarget.style.backgroundColor = '#f8fafc';
                    },
                    type3: 'change',
                    method3: async (e) => {
                        if (e && e.target) {
                            const selectedEventName = e.target.value
                            const selectedOption = e.target.options[e.target.selectedIndex]
                            const selectedEventId = selectedOption ? selectedOption.getAttribute('id') : null

                            const isInHouse = selectedEventName && selectedEventName.toLowerCase().includes('in-house')
                            const isSymposium = selectedEventName && selectedEventName.toLowerCase().includes('symposium')
                            const isPosterOnly = selectedEventName && selectedEventName.toLowerCase().includes('(poster only)')
                            const isUndergraduate = selectedEventName && selectedEventName.toLowerCase().includes('undergraduate')
                            const isGraduate = selectedEventName && selectedEventName.toLowerCase().includes('graduate')

                            if (isPosterOnly && !isEdit) {
                                if (uploadModal) {
                                    uploadModal.remove()
                                }
                                
                                // Open PosterSubmissionModal directly
                                const posterModal = PosterSubmissionModal({
                                    onSuccess: () => {
                                        if (window.refreshDocumentsTable) {
                                            window.refreshDocumentsTable()
                                        }
                                    }
                                })
                                document.body.appendChild(posterModal.element || posterModal)
                                return // Exit early, don't show the rest of the form
                            }

                            // Handle Symposium events
                            if (isSymposium && !isEdit && !symposiumModalActive) {
                                // If it's explicitly Undergraduate or Graduate, open ResearchChairSubmission directly
                                if (isUndergraduate) {
                                    // Close current modal first
                                    if (uploadModal) {
                                        uploadModal.remove()
                                    }
                                    // Open Undergraduate Symposium submission
                                    openSymposiumSubmission(selectedEventName, selectedEventId, 'undergraduate')
                                    return
                                } else if (isGraduate) {
                                    // Close current modal first
                                    if (uploadModal) {
                                        uploadModal.remove()
                                    }
                                    // Open Graduate Symposium submission
                                    openSymposiumSubmission(selectedEventName, selectedEventId, 'graduate')
                                    return
                                }

                                // For general symposium events (without specific type in name), 
                                // check if there are both undergraduate and graduate versions
                                try {
                                    const checkForm = new FormData()
                                    checkForm.append('getSymposiumTypes', 'true')
                                    checkForm.append('eventId', selectedEventId)

                                    const checkResponse = await fetch('/eventRequest', {
                                        method: 'POST',
                                        body: checkForm
                                    })

                                    if (checkResponse.ok) {
                                        const typesData = await checkResponse.json()
                                        const hasUndergraduate = typesData.hasUndergraduate || false
                                        const hasGraduate = typesData.hasGraduate || false

                                        if (hasUndergraduate && hasGraduate) {
                                            // Close current modal
                                            if (uploadModal) {
                                                uploadModal.remove()
                                            }
                                            showSymposiumTypeSelection(selectedEventName, selectedEventId)
                                            return
                                        } else if (hasUndergraduate) {
                                            if (uploadModal) {
                                                uploadModal.remove()
                                            }
                                            openSymposiumSubmission(selectedEventName, selectedEventId, 'undergraduate')
                                            return
                                        } else if (hasGraduate) {
                                            if (uploadModal) {
                                                uploadModal.remove()
                                            }
                                            openSymposiumSubmission(selectedEventName, selectedEventId, 'graduate')
                                            return
                                        }
                                    }
                                } catch (error) {
                                    console.error('Error checking symposium types:', error)
                                }

                                // Fallback: Show the original SymposiumModal
                                normalFormContent.style.opacity = '0'
                                normalFormContent.style.transform = 'translateX(-20px)'

                                setTimeout(() => {
                                    normalFormContent.style.display = 'none'
                                    showSymposiumInContainer(selectedEventName, selectedEventId)
                                    symposiumPlaceholder.style.display = 'block'
                                    symposiumPlaceholder.style.opacity = '0'
                                    symposiumPlaceholder.style.transform = 'translateX(20px)'

                                    setTimeout(() => {
                                        symposiumPlaceholder.style.opacity = '1'
                                        symposiumPlaceholder.style.transform = 'translateX(0)'
                                    }, 50)

                                    const modalTitle = document.querySelector('#modalTitle')
                                    if (modalTitle) modalTitle.innerText = 'Symposium Submission'
                                    submitBtn.style.display = 'none'
                                    isSymposiumMode = true
                                    symposiumModalActive = true
                                }, 300)
                                return
                            }

                            // Update form data
                            formData.eventName = selectedEventName
                            formData.eventId = selectedEventId

                            // Show the rest of the form when an event is selected
                            if (selectedEventName && selectedEventName !== '-- Select Event Name --') {
                                twoColumnLayout.style.display = 'grid'
                                twoColumnLayout.style.opacity = '0'
                                twoColumnLayout.style.transform = 'translateY(10px)'

                                fileSection.style.display = 'block'
                                fileSection.style.opacity = '0'
                                fileSection.style.transform = 'translateY(10px)'

                                setTimeout(() => {
                                    twoColumnLayout.style.opacity = '1'
                                    twoColumnLayout.style.transform = 'translateY(0)'
                                    fileSection.style.opacity = '1'
                                    fileSection.style.transform = 'translateY(0)'
                                }, 50)
                            }

                            // Show/hide Local Files section for In-House events
                            if (localFilesSection) {
                                localFilesSection.style.display = isInHouse ? 'block' : 'none'
                            }
                        }
                    }
                },
                elementHandler: async (el) => {
                    if (!el) return
                    el.innerHTML = ''

                    const defaultOption = $({
                        tag: 'option',
                        text: '-- Select Event Name --',
                        att: { disabled: true, selected: true, value: '' },
                        style: { color: '#94a3b8' }
                    })
                    el.appendChild(defaultOption)

                    const form = new FormData()
                    form.append('getEvent', 'true')

                    try {
                        const response = await fetch('/eventRequest', {
                            method: 'POST',
                            body: form
                        })

                        if (response.ok) {
                            const data = await response.json()
                            data.forEach(val => {
                                el.appendChild($({
                                    tag: 'option',
                                    text: val.name,
                                    style: { backgroundColor: '#ffffff', fontSize: '14px', color: '#1a2a3a' },
                                    att: { id: val.id, value: val.name }
                                }))
                            })
                        } else {
                            console.error('Failed to fetch events:', response.status)
                        }
                    } catch (error) {
                        console.error('Error fetching events:', error)
                    }

                    if (isEdit && editData?.eventName) {
                        el.value = editData.eventName
                        const changeEvent = new Event('change')
                        el.dispatchEvent(changeEvent)
                    }
                }
            })
            eventField.appendChild(eventSelect)

            // Two column layout - Initially hidden until event is selected
            const twoColumnLayout = $({
                tag: 'div',
                style: {
                    display: 'none', // Initially hidden
                    gridTemplateColumns: '1fr 1fr',
                    gap: '20px',
                    marginBottom: '20px',
                    opacity: '0',
                    transition: 'all 0.3s ease'
                }
            })

            // Title field
            const titleField = $({ tag: 'div', style: { marginBottom: '0' } })
            titleField.appendChild($({
                tag: 'label',
                text: 'Research/Extension Title *',
                style: { display: 'block', color: '#475569', marginBottom: '8px', fontSize: '13px', fontWeight: '600' }
            }))
            titleInput = $({
                tag: 'input',
                att: { type: 'text', placeholder: 'research or extension title', value: isEdit ? capitalizeFirstLetter(editData?.title || '') : '' },
                style: {
                    width: '100%',
                    padding: '10px 12px',
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e8ecf0',
                    borderRadius: '10px',
                    color: '#1a2a3a',
                    fontSize: '14px',
                    transition: 'all 0.2s ease'
                },
                event: {
                    type: 'focus',
                    method: (e) => {
                        e.currentTarget.style.borderColor = '#1976D2';
                        e.currentTarget.style.outline = 'none';
                        e.currentTarget.style.backgroundColor = '#ffffff';
                    },
                    type2: 'blur',
                    method2: (e) => {
                        e.currentTarget.style.borderColor = '#e8ecf0';
                        e.currentTarget.style.backgroundColor = '#f8fafc';
                    },
                    type3: 'input',
                    method3: (e) => {
                        formData.title = capitalizeFirstLetter(e.target.value);
                        e.target.value = formData.title;
                    }
                }
            })
            titleField.appendChild(titleInput)

            // Campus field
            const campusField = $({ tag: 'div', style: { marginBottom: '0' } })
            campusField.appendChild($({
                tag: 'label',
                text: 'Campus *',
                style: { display: 'block', color: '#475569', marginBottom: '8px', fontSize: '13px', fontWeight: '600' }
            }))
            campusSelect = $({
                tag: 'select',
                style: {
                    width: '100%',
                    padding: '10px 12px',
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e8ecf0',
                    borderRadius: '10px',
                    color: '#1a2a3a',
                    fontSize: '14px',
                    transition: 'all 0.2s ease'
                },
                event: {
                    type: 'mouseenter',
                    method: (e) => {
                        e.currentTarget.style.borderColor = '#cbd5e1';
                        e.currentTarget.style.backgroundColor = '#f1f5f9';
                    },
                    type2: 'mouseleave',
                    method2: (e) => {
                        e.currentTarget.style.borderColor = '#e8ecf0';
                        e.currentTarget.style.backgroundColor = '#f8fafc';
                    },
                    type3: 'change',
                    method3: (e) => { formData.campus = e.target.value }
                },
                elementHandler: (el) => {
                    const campuses = ['Roxas City Main', 'Sigma', 'Dayao', 'Dumarao', 'Burias', 'Mambusao', 'Pontevedra', 'Pilar', 'Tapaz']
                    const defaultOption = $({ tag: 'option', text: '-- Select Campus --', att: { value: '', disabled: true, selected: true }, style: { color: '#94a3b8' } })
                    el.appendChild(defaultOption)
                    campuses.forEach(campus => {
                        el.appendChild($({ tag: 'option', text: campus, att: { value: campus }, style: { color: '#1a2a3a' } }))
                    })
                    if (isEdit && editData?.campus) el.value = editData.campus
                }
            })
            campusField.appendChild(campusSelect)

            // Category field
            const categoryField = $({ tag: 'div', style: { marginBottom: '0' } })
            categoryField.appendChild($({
                tag: 'label',
                text: 'Category *',
                style: { display: 'block', color: '#475569', marginBottom: '8px', fontSize: '13px', fontWeight: '600' }
            }))
            categorySelect = $({
                tag: 'select',
                style: {
                    width: '100%',
                    padding: '10px 12px',
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e8ecf0',
                    borderRadius: '10px',
                    color: '#1a2a3a',
                    fontSize: '14px',
                    transition: 'all 0.2s ease'
                },
                event: {
                    type: 'mouseenter',
                    method: (e) => {
                        e.currentTarget.style.borderColor = '#cbd5e1';
                        e.currentTarget.style.backgroundColor = '#f1f5f9';
                    },
                    type2: 'mouseleave',
                    method2: (e) => {
                        e.currentTarget.style.borderColor = '#e8ecf0';
                        e.currentTarget.style.backgroundColor = '#f8fafc';
                    },
                    type3: 'change',
                    method3: (e) => {
                        formData.category = e.target.value
                        if (centerSelect) {
                            const centers = categoryToCenters[e.target.value] || Object.keys(centerCategoryMapping)
                            centerSelect.innerHTML = ''
                            const defaultOption = $({ tag: 'option', text: '-- Select Center --', att: { value: '', disabled: true, selected: true }, style: { color: '#94a3b8' } })
                            centerSelect.appendChild(defaultOption)
                            centers.forEach(center => {
                                centerSelect.appendChild($({ tag: 'option', text: center, att: { value: center }, style: { color: '#1a2a3a' } }))
                            })
                        }
                    }
                },
                elementHandler: (el) => {
                    const defaultOption = $({ tag: 'option', text: '-- Select Category --', att: { value: '', disabled: true, selected: true }, style: { color: '#94a3b8' } })
                    el.appendChild(defaultOption)
                    categories.forEach(cat => {
                        el.appendChild($({ tag: 'option', text: cat, att: { value: cat }, style: { color: '#1a2a3a' } }))
                    })
                    if (isEdit && editData?.category) el.value = editData.category
                }
            })
            categoryField.appendChild(categorySelect)

            // Center field
            const centerField = $({ tag: 'div', style: { marginBottom: '0' } })
            centerField.appendChild($({
                tag: 'label',
                text: 'Center *',
                style: { display: 'block', color: '#475569', marginBottom: '8px', fontSize: '13px', fontWeight: '600' }
            }))
            centerSelect = $({
                tag: 'select',
                style: {
                    width: '100%',
                    padding: '10px 12px',
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e8ecf0',
                    borderRadius: '10px',
                    color: '#1a2a3a',
                    fontSize: '14px',
                    transition: 'all 0.2s ease'
                },
                event: {
                    type: 'mouseenter',
                    method: (e) => {
                        e.currentTarget.style.borderColor = '#cbd5e1';
                        e.currentTarget.style.backgroundColor = '#f1f5f9';
                    },
                    type2: 'mouseleave',
                    method2: (e) => {
                        e.currentTarget.style.borderColor = '#e8ecf0';
                        e.currentTarget.style.backgroundColor = '#f8fafc';
                    },
                    type3: 'change',
                    method3: (e) => { formData.center = e.target.value }
                },
                elementHandler: (el) => {
                    const defaultOption = $({ tag: 'option', text: '-- Select Center --', att: { value: '', disabled: true, selected: true }, style: { color: '#94a3b8' } })
                    el.appendChild(defaultOption)
                    Object.keys(centerCategoryMapping).forEach(center => {
                        el.appendChild($({ tag: 'option', text: center, att: { value: center }, style: { color: '#1a2a3a' } }))
                    })
                    if (isEdit && editData?.center) el.value = editData.center
                }
            })
            centerField.appendChild(centerSelect)

            // Author field
            const authorField = $({ tag: 'div', style: { marginBottom: '0' } })
            authorField.appendChild($({
                tag: 'label',
                text: 'Main Author *',
                style: { display: 'block', color: '#475569', marginBottom: '8px', fontSize: '13px', fontWeight: '600' }
            }))
            authorInput = $({
                tag: 'input',
                att: { type: 'text', placeholder: 'Enter main author name', value: isEdit ? capitalizeFirstLetter(editData?.author || '') : '' },
                style: {
                    width: '100%',
                    padding: '10px 12px',
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e8ecf0',
                    borderRadius: '10px',
                    color: '#1a2a3a',
                    fontSize: '14px',
                    transition: 'all 0.2s ease'
                },
                event: {
                    type: 'focus',
                    method: (e) => {
                        e.currentTarget.style.borderColor = '#1976D2';
                        e.currentTarget.style.outline = 'none';
                        e.currentTarget.style.backgroundColor = '#ffffff';
                    },
                    type2: 'blur',
                    method2: (e) => {
                        e.currentTarget.style.borderColor = '#e8ecf0';
                        e.currentTarget.style.backgroundColor = '#f8fafc';
                    },
                    type3: 'input',
                    method3: (e) => {
                        formData.author = capitalizeFirstLetter(e.target.value);
                        e.target.value = formData.author;
                    }
                }
            })
            authorField.appendChild(authorInput)

            // Presenter field - FIXED VERSION
            const presenterField = $({ tag: 'div', style: { marginBottom: '0' } })

            // Create label with warning icon
            const labelWrapper = $({
                tag: 'div',
                style: {
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    marginBottom: '8px'
                }
            })

            // Add the presenter label
            const presenterLabel = $({
                tag: 'label',
                text: 'Presenter *',
                style: {
                    display: 'block',
                    color: '#475569',
                    fontSize: '13px',
                    fontWeight: '600'
                }
            })
            labelWrapper.appendChild(presenterLabel)

            // Add warning icon
            const warningIcon = $({
                tag: 'i',
                att: {
                    className: 'fas fa-exclamation-triangle',
                    title: 'The presenter name will be printed on the certificate and cannot be changed after submission.'
                },
                style: {
                    color: '#FF9800',
                    fontSize: '14px',
                    cursor: 'help'
                }
            })
            labelWrapper.appendChild(warningIcon)

            // Append label wrapper to presenter field
            presenterField.appendChild(labelWrapper)

            // Add warning message
            const warningMessage = $({
                tag: 'div',
                style: {
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '8px',
                    backgroundColor: '#FFF8E1',
                    borderLeft: '3px solid #FF9800',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    marginBottom: '10px'
                },
                child: [
                    $({
                        tag: 'i',
                        att: { className: 'fas fa-info-circle' },
                        style: {
                            color: '#FF9800',
                            fontSize: '13px',
                            marginTop: '1px'
                        }
                    }),
                    $({
                        tag: 'span',
                        text: 'The presenter name will appear on the certificate and cannot be changed after submission.',
                        style: {
                            color: '#795548',
                            fontSize: '12px',
                            lineHeight: '1.4'
                        }
                    })
                ]
            })
            presenterField.appendChild(warningMessage)

            // Add presenter input
            presenterInput = $({
                tag: 'input',
                att: {
                    type: 'text',
                    placeholder: 'Enter presenter name',
                    value: isEdit ? capitalizeFirstLetter(editData?.presenter || '') : ''
                },
                style: {
                    width: '100%',
                    padding: '10px 12px',
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e8ecf0',
                    borderRadius: '10px',
                    color: '#1a2a3a',
                    fontSize: '14px',
                    transition: 'all 0.2s ease'
                },
                event: {
                    type: 'focus',
                    method: (e) => {
                        e.currentTarget.style.borderColor = '#1976D2';
                        e.currentTarget.style.outline = 'none';
                        e.currentTarget.style.backgroundColor = '#ffffff';
                    },
                    type2: 'blur',
                    method2: (e) => {
                        e.currentTarget.style.borderColor = '#e8ecf0';
                        e.currentTarget.style.backgroundColor = '#f8fafc';
                    },
                    type3: 'input',
                    method3: (e) => {
                        formData.presenter = capitalizeFirstLetter(e.target.value);
                        e.target.value = formData.presenter;
                    }
                }
            })
            presenterField.appendChild(presenterInput)

            // Co-authors field
            const coAuthorField = $({ tag: 'div', style: { marginBottom: '0' } })
            coAuthorField.appendChild($({
                tag: 'label',
                text: 'Co-Authors',
                style: { display: 'block', color: '#475569', marginBottom: '8px', fontSize: '13px', fontWeight: '600' }
            }))

            const coAuthorInputGroup = $({
                tag: 'div',
                style: { display: 'flex', gap: '10px', marginBottom: '12px' }
            })

            coAuthorInput = $({
                tag: 'input',
                att: { type: 'text', placeholder: 'Enter co-author name' },
                style: {
                    flex: 1,
                    padding: '10px 12px',
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e8ecf0',
                    borderRadius: '10px',
                    color: '#1a2a3a',
                    fontSize: '14px',
                    transition: 'all 0.2s ease'
                },
                event: {
                    type: 'focus',
                    method: (e) => {
                        e.currentTarget.style.borderColor = '#1976D2';
                        e.currentTarget.style.outline = 'none';
                        e.currentTarget.style.backgroundColor = '#ffffff';
                    },
                    type2: 'blur',
                    method2: (e) => {
                        e.currentTarget.style.borderColor = '#e8ecf0';
                        e.currentTarget.style.backgroundColor = '#f8fafc';
                    },
                    type3: 'input',
                    method3: (e) => {
                        e.target.value = capitalizeFirstLetter(e.target.value);
                    }
                }
            })

            const addCoAuthorBtn = $({
                tag: 'button',
                text: 'Add',
                style: {
                    padding: '8px 20px',
                    backgroundColor: '#1976D2',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#fff',
                    cursor: 'pointer',
                    fontSize: '14px',
                    fontWeight: '500',
                    transition: 'all 0.2s ease'
                },
                event: {
                    type: 'click',
                    method: () => {
                        const name = coAuthorInput.value.trim()
                        if (name) {
                            formData.coAuthors.push(name)
                            updateCoAuthorList()
                            coAuthorInput.value = ''
                        }
                    },
                    type2: 'mouseenter',
                    method2: (e) => { e.currentTarget.style.backgroundColor = '#1565C0' },
                    type3: 'mouseleave',
                    method3: (e) => { e.currentTarget.style.backgroundColor = '#1976D2' }
                }
            })

            coAuthorInputGroup.appendChild(coAuthorInput)
            coAuthorInputGroup.appendChild(addCoAuthorBtn)

            coAuthorList = $({
                tag: 'div',
                style: { display: 'flex', flexWrap: 'wrap', gap: '8px' }
            })

            const updateCoAuthorList = () => {
                coAuthorList.innerHTML = ''
                formData.coAuthors.forEach((author, idx) => {
                    const tag = $({
                        tag: 'div',
                        style: {
                            backgroundColor: '#e8f5e9',
                            padding: '4px 10px',
                            borderRadius: '20px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '8px',
                            fontSize: '12px'
                        },
                        child: [
                            $({ tag: 'span', text: author, style: { color: '#2e7d32' } }),
                            $({
                                tag: 'i',
                                att: { className: 'fas fa-times' },
                                style: { color: '#666', fontSize: '10px', cursor: 'pointer', transition: 'all 0.2s ease' },
                                event: {
                                    type: 'click',
                                    method: () => {
                                        formData.coAuthors.splice(idx, 1)
                                        updateCoAuthorList()
                                    },
                                    type2: 'mouseenter',
                                    method2: (e) => { e.currentTarget.style.color = '#ef4444' },
                                    type3: 'mouseleave',
                                    method3: (e) => { e.currentTarget.style.color = '#666' }
                                }
                            })
                        ]
                    })
                    coAuthorList.appendChild(tag)
                })
            }

            if (isEdit && editData?.coAuthors) {
                formData.coAuthors = [...editData.coAuthors]
                updateCoAuthorList()
            }

            coAuthorField.appendChild(coAuthorInputGroup)
            coAuthorField.appendChild(coAuthorList)

            // Add all fields to two column layout in the correct order
            twoColumnLayout.appendChild(titleField)
            twoColumnLayout.appendChild(campusField)
            twoColumnLayout.appendChild(categoryField)
            twoColumnLayout.appendChild(centerField)
            twoColumnLayout.appendChild(authorField)
            twoColumnLayout.appendChild(presenterField)
            twoColumnLayout.appendChild(coAuthorField)

            // Build the form - Add event field first, then twoColumnLayout
            formBody.appendChild(eventField)
            formBody.appendChild(twoColumnLayout)

            // File upload sections - Initially hidden
            const fileSection = $({
                tag: 'div',
                style: {
                    marginTop: '20px',
                    paddingTop: '20px',
                    borderTop: '1px solid #e8ecf0',
                    display: 'none', // Initially hidden
                    opacity: '0',
                    transition: 'all 0.3s ease'
                }
            })

            fileSection.appendChild($({
                tag: 'h4',
                text: 'Attachments',
                style: { color: '#1a2a3a', marginBottom: '16px', fontSize: '16px', fontWeight: '600' }
            }))

            const fileGrid = $({
                tag: 'div',
                style: {
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '20px'
                }
            })

            // Pass isEdit and editData to FileUploadField
            fileGrid.appendChild(FileUploadField({ label: 'Research Entry File', fieldName: 'researchFile', isEditMode: isEdit, editData: editData }))
            fileGrid.appendChild(FileUploadField({ label: 'Endorsement Letter', fieldName: 'endorsementFile', isEditMode: isEdit, editData: editData }))

            fileSection.appendChild(fileGrid)

            // Dynamic Program File section for In-House only
            localFilesSection = $({
                tag: 'div',
                style: {
                    marginTop: '20px',
                    padding: '20px',
                    backgroundColor: '#f8fafc',
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    display: 'none'
                }
            })
            localFilesTitle = $({
                tag: 'h4',
                text: 'Local Files',
                style: { color: '#1976D2', marginBottom: '16px', fontSize: '16px', fontWeight: '600' }
            })
            localFilesSection.appendChild(localFilesTitle)

            const localFieldsGrid = $({
                tag: 'div',
                style: {
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '20px'
                }
            })

            localFieldsGrid.appendChild(LocalFilesUploadField({ label: 'Program File *', fieldName: 'programFile', isEditMode: isEdit, editData: editData }))
            localFieldsGrid.appendChild(LocalFilesUploadField({ label: 'Certificate', fieldName: 'certificateFile', isEditMode: isEdit, editData: editData }))

            localFilesSection.appendChild(localFieldsGrid)

            fileSection.appendChild(localFilesSection)
            formBody.appendChild(fileSection)

            container.appendChild(formBody)

            if (isEdit && editData?.eventName) {
                twoColumnLayout.style.display = 'grid'
                twoColumnLayout.style.opacity = '1'
                fileSection.style.display = 'block'
                fileSection.style.opacity = '1'
                formBody.style.display = 'block'
            }

            return container
        }

        function showSymposiumInContainer(eventName, eventId) {
            const currentModal = modal;
            currentModal.remove();
            const symposiumModal = SymposiumModal({
                eventName: eventName,
                eventId: eventId,
                onClose: () => {
                    if (window.refreshDocumentsTable) {
                        window.refreshDocumentsTable();
                    }
                },
                onSuccess: () => {
                    if (window.refreshDocumentsTable) {
                        window.refreshDocumentsTable();
                    }
                }
            });

            document.body.appendChild(symposiumModal);
        }

        function FileUploadField({ label, fieldName, isEditMode = false, editData = null }) {
            const container = $({ tag: 'div', style: { marginBottom: '0' } })
            container.appendChild($({
                tag: 'label',
                text: label,
                style: { display: 'block', color: '#475569', marginBottom: '8px', fontSize: '13px', fontWeight: '600' }
            }))

            const uploadArea = $({
                tag: 'div',
                style: {
                    border: '2px dashed #cbd5e1',
                    borderRadius: '12px',
                    padding: '24px',
                    textAlign: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    backgroundColor: '#f8fafc'
                },
                event: {
                    type: 'click',
                    method: () => fileInput.click(),
                    type2: 'mouseenter',
                    method2: (e) => {
                        e.currentTarget.style.borderColor = '#1976D2';
                        e.currentTarget.style.backgroundColor = '#f1f5f9';
                    },
                    type3: 'mouseleave',
                    method3: (e) => {
                        e.currentTarget.style.borderColor = '#cbd5e1';
                        e.currentTarget.style.backgroundColor = '#f8fafc';
                    }
                }
            })

            uploadArea.appendChild($({
                tag: 'i', att: { className: 'fas fa-cloud-upload-alt' },
                style: { fontSize: '32px', color: '#1976D2', marginBottom: '12px', display: 'block' }
            }))
            uploadArea.appendChild($({
                tag: 'div', text: `Click to upload ${label}`,
                style: { color: '#1a2a3a', fontSize: '14px', fontWeight: '500' }
            }))
            uploadArea.appendChild($({
                tag: 'div', text: '(PDF only, Max 10MB)',
                style: { color: '#64748b', fontSize: '12px', marginTop: '6px' }
            }))

            const fileNameDisplay = $({
                tag: 'div', style: { marginTop: '12px', fontSize: '13px', textAlign: 'center', fontWeight: '500' }
            })

            // Only show existing file if we're in edit mode
            if (isEditMode && editData) {
                let existingUrl = null;
                let existingName = null;
                let fileType = 'research';

                if (fieldName === 'researchFile') {
                    existingUrl = editData.researchFile;
                    existingName = 'Research File';
                    fileType = 'research';
                } else if (fieldName === 'endorsementFile') {
                    existingUrl = editData.endorsementFile;
                    existingName = 'Endorsement Letter';
                    fileType = 'endorsement';
                }

                if (existingUrl && existingUrl !== '—' && existingUrl !== null && existingUrl !== '' && existingUrl !== 'null') {
                    const existingFileContainer = $({
                        tag: 'div',
                        style: {
                            marginTop: '8px',
                            padding: '10px 14px',
                            backgroundColor: '#e3f2fd',
                            borderRadius: '8px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                            border: '1px solid #bbdefb',
                            flexWrap: 'wrap',
                            justifyContent: 'center'
                        },
                        child: [
                            $({
                                tag: 'i',
                                att: { className: 'fas fa-file-pdf' },
                                style: { color: '#1976D2', fontSize: '16px' }
                            }),
                            $({
                                tag: 'span',
                                text: `Existing: ${existingName}`,
                                style: { color: '#1a2a3a', fontSize: '12px', flex: 1 }
                            }),
                            $({
                                tag: 'span',
                                style: {
                                    color: '#1976D2',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    fontSize: '12px',
                                    cursor: 'pointer',
                                    padding: '4px 8px',
                                    borderRadius: '4px',
                                    backgroundColor: '#bbdefb',
                                    transition: 'all 0.2s ease'
                                },
                                child: [
                                    $({ tag: 'i', att: { className: 'fas fa-eye' }, style: { fontSize: '12px' } }),
                                    $({ tag: 'span', text: 'View' })
                                ],
                                event: {
                                    type: 'click',
                                    method: (e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        viewFileInModal(existingUrl, fileType);
                                    },
                                    type2: 'mouseenter',
                                    method2: (e) => {
                                        e.currentTarget.style.backgroundColor = '#90caf9';
                                        e.currentTarget.style.transform = 'scale(1.02)';
                                    },
                                    type3: 'mouseleave',
                                    method3: (e) => {
                                        e.currentTarget.style.backgroundColor = '#bbdefb';
                                        e.currentTarget.style.transform = 'scale(1)';
                                    }
                                }
                            }),
                            $({
                                tag: 'span',
                                text: '(Optional - Upload new to replace)',
                                style: { color: '#64748b', fontSize: '11px', fontStyle: 'italic' }
                            })
                        ]
                    })
                    fileNameDisplay.appendChild(existingFileContainer)
                }
            }

            const fileInput = $({
                tag: 'input',
                att: { type: 'file', accept: '.pdf,application/pdf', style: 'display: none' },
                event: {
                    type: 'change',
                    method: (e) => {
                        const file = e.target.files[0]
                        if (file) {
                            if (file.type !== 'application/pdf') {
                                alert('Please select a valid PDF file')
                                fileInput.value = ''
                                return
                            }
                            if (file.size > 10 * 1024 * 1024) {
                                alert('File size exceeds 10MB limit')
                                fileInput.value = ''
                                return
                            }
                            formData[fieldName] = file
                            // Clear existing file display and show new file
                            fileNameDisplay.innerHTML = ''
                            const newFileSpan = $({
                                tag: 'span',
                                text: `✓ New file selected: ${file.name}`,
                                style: { color: '#2e7d32', fontSize: '13px' }
                            })
                            fileNameDisplay.appendChild(newFileSpan)
                        }
                    }
                }
            })

            container.appendChild(uploadArea)
            container.appendChild(fileNameDisplay)
            container.appendChild(fileInput)

            return container
        }
    }

    const showSymposiumTypeSelection = (eventName, eventId) => {
        const modal = $({
            tag: 'div',
            style: {
                position: 'fixed',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                backgroundColor: 'rgba(0,0,0,0.6)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 200,
                backdropFilter: 'blur(4px)'
            }
        })

        const modalContent = $({
            tag: 'div',
            style: {
                backgroundColor: '#ffffff',
                borderRadius: '24px',
                padding: '32px',
                maxWidth: '500px',
                width: '90%',
                boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)'
            }
        })

        const header = $({
            tag: 'div',
            style: {
                textAlign: 'center',
                marginBottom: '24px'
            },
            child: [
                $({
                    tag: 'h2',
                    text: 'Select Symposium Type',
                    style: { color: '#1a2a3a', fontSize: '22px', fontWeight: '700', margin: '0 0 8px 0' }
                }),
                $({
                    tag: 'p',
                    text: `This event has both Undergraduate and Graduate symposium options. Please select one:`,
                    style: { color: '#64748b', fontSize: '14px', margin: 0 }
                })
            ]
        })

        const optionsContainer = $({
            tag: 'div',
            style: {
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                marginBottom: '24px'
            }
        })

        // Undergraduate option
        const undergradOption = $({
            tag: 'div',
            style: {
                display: 'flex',
                alignItems: 'center',
                padding: '16px 20px',
                backgroundColor: '#f8fafc',
                borderRadius: '12px',
                border: '2px solid #e8ecf0',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
            },
            event: {
                type: 'click',
                method: () => {
                    modal.remove()
                    openSymposiumSubmission(eventName, eventId, 'undergraduate')
                },
                type2: 'mouseenter',
                method2: (e) => {
                    e.currentTarget.style.borderColor = '#1976D2';
                    e.currentTarget.style.backgroundColor = '#e3f2fd';
                },
                type3: 'mouseleave',
                method3: (e) => {
                    e.currentTarget.style.borderColor = '#e8ecf0';
                    e.currentTarget.style.backgroundColor = '#f8fafc';
                }
            },
            child: [
                $({
                    tag: 'div',
                    style: {
                        width: '40px',
                        height: '40px',
                        borderRadius: '50%',
                        backgroundColor: '#E3F2FD',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: '16px'
                    },
                    child: [
                        $({
                            tag: 'i',
                            att: { className: 'fas fa-user-graduate' },
                            style: { color: '#1976D2', fontSize: '18px' }
                        })
                    ]
                }),
                $({
                    tag: 'div',
                    style: { flex: 1 },
                    child: [
                        $({
                            tag: 'div',
                            text: 'Undergraduate Symposium',
                            style: { color: '#1a2a3a', fontSize: '16px', fontWeight: '600' }
                        }),
                        $({
                            tag: 'div',
                            text: 'For undergraduate student research papers',
                            style: { color: '#64748b', fontSize: '13px' }
                        })
                    ]
                }),
                $({
                    tag: 'i',
                    att: { className: 'fas fa-chevron-right' },
                    style: { color: '#94a3b8', fontSize: '14px' }
                })
            ]
        })

        // Graduate option
        const gradOption = $({
            tag: 'div',
            style: {
                display: 'flex',
                alignItems: 'center',
                padding: '16px 20px',
                backgroundColor: '#f8fafc',
                borderRadius: '12px',
                border: '2px solid #e8ecf0',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
            },
            event: {
                type: 'click',
                method: () => {
                    modal.remove()
                    openSymposiumSubmission(eventName, eventId, 'graduate')
                },
                type2: 'mouseenter',
                method2: (e) => {
                    e.currentTarget.style.borderColor = '#7B1FA2';
                    e.currentTarget.style.backgroundColor = '#F3E5F5';
                },
                type3: 'mouseleave',
                method3: (e) => {
                    e.currentTarget.style.borderColor = '#e8ecf0';
                    e.currentTarget.style.backgroundColor = '#f8fafc';
                }
            },
            child: [
                $({
                    tag: 'div',
                    style: {
                        width: '40px',
                        height: '40px',
                        borderRadius: '50%',
                        backgroundColor: '#F3E5F5',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: '16px'
                    },
                    child: [
                        $({
                            tag: 'i',
                            att: { className: 'fas fa-graduation-cap' },
                            style: { color: '#7B1FA2', fontSize: '18px' }
                        })
                    ]
                }),
                $({
                    tag: 'div',
                    style: { flex: 1 },
                    child: [
                        $({
                            tag: 'div',
                            text: 'Graduate Symposium',
                            style: { color: '#1a2a3a', fontSize: '16px', fontWeight: '600' }
                        }),
                        $({
                            tag: 'div',
                            text: 'For graduate student research papers',
                            style: { color: '#64748b', fontSize: '13px' }
                        })
                    ]
                }),
                $({
                    tag: 'i',
                    att: { className: 'fas fa-chevron-right' },
                    style: { color: '#94a3b8', fontSize: '14px' }
                })
            ]
        })

        optionsContainer.appendChild(undergradOption)
        optionsContainer.appendChild(gradOption)

        const cancelBtn = $({
            tag: 'button',
            text: 'Cancel',
            style: {
                width: '100%',
                padding: '12px',
                backgroundColor: '#f1f5f9',
                border: 'none',
                borderRadius: '10px',
                color: '#475569',
                fontSize: '14px',
                fontWeight: '500',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
            },
            event: {
                type: 'click',
                method: () => modal.remove(),
                type2: 'mouseenter',
                method2: (e) => {
                    e.currentTarget.style.backgroundColor = '#e8ecf0';
                },
                type3: 'mouseleave',
                method3: (e) => {
                    e.currentTarget.style.backgroundColor = '#f1f5f9';
                }
            }
        })

        modalContent.appendChild(header)
        modalContent.appendChild(optionsContainer)
        modalContent.appendChild(cancelBtn)
        modal.appendChild(modalContent)
        document.body.appendChild(modal)
    }

    const openSymposiumSubmission = (eventName, eventId, paperType) => {
        ResearchChairSubmissionModal({
            eventName: eventName,
            eventId: eventId,
            paperType: paperType,
            onClose: () => {
                if (window.refreshDocumentsTable) {
                    window.refreshDocumentsTable()
                }
            },
            onSuccess: () => {
                if (window.refreshDocumentsTable) {
                    window.refreshDocumentsTable()
                }
            }
        })
    }

    function capitalizeFirstLetter(str) {
        if (!str) return str;
        return str.split(' ').map(word => {
            if (word.length === 0) return word;
            return word.charAt(0).toUpperCase() + word.slice(1);
        }).join(' ');
    }

    // Create the main UI
    const createMainUI = () => {
        const container = $({
            tag: 'div',
            att: { className: 'user-research-documents' },
            style: {
                padding: '24px',
                backgroundColor: '#ffffff',
                colorScheme: 'light',
                height: '100vh',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                boxSizing: 'border-box'
            }
        })

        // Header
        const header = $({
            tag: 'div',
            style: {
                marginBottom: '24px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '16px'
            }
        })

        const titleSection = $({
            tag: 'div',
            child: [
                $({ tag: 'h1', text: 'Research Documents', style: { color: '#14243b', fontSize: '30px', margin: 0, marginBottom: '8px' } }),
                $({ tag: 'p', text: 'Manage and track all research submissions of this center', style: { color: '#52657c', fontSize: '14px', margin: 0 } })
            ]
        })

        const buttonGroup = $({
            tag: 'div',
            style: {
                display: 'flex',
                gap: '12px'
            }
        })

        const posterBtn = $({
            tag: 'button',
            style: {
                backgroundColor: '#ffffff',
                border: '1px solid #e8ecf0',
                borderRadius: '12px',
                padding: '12px 28px',
                color: '#1a2a3a',
                fontSize: '14px',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                transition: 'all 0.25s ease',
                boxShadow: '0 1px 2px rgba(0,0,0,0.04)'
            },
            child: [
                $({
                    tag: 'i',
                    att: { className: 'fas fa-image' },
                    style: { color: '#E91E63', fontSize: '16px' }
                }),
                $({ tag: 'span', text: 'Submitted Poster', style: { fontWeight: '600' } })
            ],
            event: {
                type: 'click',
                method: () => {
                    const choiceModal = PosterViewModel({
                        onSuccess: () => {
                            if (window.refreshDocumentsTable) {
                                window.refreshDocumentsTable()
                            }
                        }
                    })
                    document.body.appendChild(choiceModal.element || choiceModal)
                },
                type2: 'mouseenter',
                method2: (e) => {
                    e.currentTarget.style.backgroundColor = '#f8fafc';
                    e.currentTarget.style.borderColor = '#cbd5e1';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0 8px 16px rgba(0,0,0,0.08)';
                },
                type3: 'mouseleave',
                method3: (e) => {
                    e.currentTarget.style.backgroundColor = '#ffffff';
                    e.currentTarget.style.borderColor = '#e8ecf0';
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 1px 2px rgba(0,0,0,0.04)';
                }
            }
        })

        const uploadBtn = $({
            tag: 'button',
            style: {
                backgroundColor: '#ffffff',
                border: '1px solid #e8ecf0',
                borderRadius: '12px',
                padding: '12px 28px',
                color: '#1a2a3a',
                fontSize: '14px',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                transition: 'all 0.25s ease',
                boxShadow: '0 1px 2px rgba(0,0,0,0.04)'
            },
            child: [
                $({
                    tag: 'i',
                    att: { className: 'fas fa-plus-circle' },
                    style: { color: '#1976D2', fontSize: '16px' }
                }),
                $({ tag: 'span', text: 'Submit Entry', style: { fontWeight: '600' } })
            ],
            event: {
                type: 'click',
                method: () => openUploadModal(false),
                type2: 'mouseenter',
                method2: (e) => {
                    e.currentTarget.style.backgroundColor = '#f8fafc';
                    e.currentTarget.style.borderColor = '#cbd5e1';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0 8px 16px rgba(0,0,0,0.08)';
                },
                type3: 'mouseleave',
                method3: (e) => {
                    e.currentTarget.style.backgroundColor = '#ffffff';
                    e.currentTarget.style.borderColor = '#e8ecf0';
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 1px 2px rgba(0,0,0,0.04)';
                }
            }
        })

        const viewResearchesBtn = $({
            tag: 'button',
            style: {
                backgroundColor: '#1976D2',
                border: 'none',
                borderRadius: '12px',
                padding: '12px 28px',
                color: '#ffffff',
                fontSize: '14px',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                transition: 'all 0.25s ease',
                boxShadow: '0 2px 4px rgba(25, 118, 210, 0.2)'
            },
            child: [
                $({
                    tag: 'i',
                    att: { className: 'fas fa-table-list' },
                    style: { fontSize: '15px' }
                }),
                $({ tag: 'span', text: 'View Researches' })
            ],
            event: {
                type: 'click',
                method: () => openViewResearchesModal(),
                type2: 'mouseenter',
                method2: (e) => {
                    e.currentTarget.style.backgroundColor = '#1565C0';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0 8px 20px rgba(25, 118, 210, 0.3)';
                },
                type3: 'mouseleave',
                method3: (e) => {
                    e.currentTarget.style.backgroundColor = '#1976D2';
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 2px 4px rgba(25, 118, 210, 0.2)';
                }
            }
        })

        buttonGroup.appendChild(posterBtn)
        buttonGroup.appendChild(uploadBtn)
        buttonGroup.appendChild(viewResearchesBtn)
        header.appendChild(titleSection)
        header.appendChild(buttonGroup)

        // Stats cards
        const statsContainer = $({
            tag: 'div',
            style: {
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '16px',
                marginBottom: '24px'
            },
            att: { className: 'stats-container' }
        })

        const stats = [
            { label: 'Total Documents', value: '0', icon: 'fa-file-alt', color: '#1976D2', filter: 'all', description: 'All submissions' },
            { label: 'Pending Proposal/Paper', value: '0', icon: 'fa-clock', color: '#FF9800', filter: 'pending', description: 'Awaiting review' },
            { label: 'Accepted Proposal/Paper', value: '0', icon: 'fa-check-circle', color: '#4CAF50', filter: 'accepted', description: 'Approved documents' },
            { label: 'Rejected Proposal/Paper', value: '0', icon: 'fa-times-circle', color: '#f44336', filter: 'rejected', description: 'Returned for revision' }
        ]

        stats.forEach((stat, index) => {
            const card = $({
                tag: 'div',
                att: { className: 'stat-card' },
                style: {
                    backgroundColor: '#ffffff',
                    borderRadius: '16px',
                    padding: '24px 20px',
                    border: '2px solid #e8ecf0',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.05), 0 1px 2px rgba(0,0,0,0.03)',
                    transition: 'all 0.3s ease',
                    cursor: 'pointer'
                },
                event: {
                    type: 'click',
                    method: () => {
                        const newFilter = currentFilter === stat.filter ? 'all' : stat.filter
                        filterTableByStatus(newFilter)

                        const statCards = document.querySelectorAll('.stat-card')
                        statCards.forEach((c, i) => {
                            const cardFilter = ['all', 'pending', 'accepted', 'rejected'][i]
                            if (cardFilter === newFilter) {
                                c.style.borderColor = getStatusColor(cardFilter)
                                c.style.boxShadow = `0 0 0 2px ${getStatusColor(cardFilter)}40, 0 12px 24px rgba(0,0,0,0.08)`
                                c.style.transform = 'translateY(-4px)'
                            } else {
                                c.style.borderColor = '#e8ecf0'
                                c.style.boxShadow = '0 1px 3px rgba(0,0,0,0.05), 0 1px 2px rgba(0,0,0,0.03)'
                                c.style.transform = 'translateY(0)'
                            }
                        })
                    },
                    type2: 'mouseenter',
                    method2: (e) => {
                        e.currentTarget.style.transform = 'translateY(-4px)';
                        e.currentTarget.style.boxShadow = '0 12px 24px rgba(0,0,0,0.08), 0 4px 8px rgba(0,0,0,0.04)';
                        if (currentFilter !== stat.filter) {
                            e.currentTarget.style.borderColor = stat.color;
                        }
                    },
                    type3: 'mouseleave',
                    method3: (e) => {
                        if (currentFilter !== stat.filter) {
                            e.currentTarget.style.transform = 'translateY(0)';
                            e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.05), 0 1px 2px rgba(0,0,0,0.03)';
                            e.currentTarget.style.borderColor = '#e8ecf0';
                        }
                    }
                },
                child: [
                    $({
                        tag: 'div',
                        style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' },
                        child: [
                            $({
                                tag: 'span',
                                text: stat.label,
                                style: { color: '#5a6874', fontSize: '14px', fontWeight: '500', letterSpacing: '0.3px' }
                            }),
                            $({
                                tag: 'div',
                                style: {
                                    backgroundColor: `${stat.color}10`,
                                    borderRadius: '12px',
                                    padding: '8px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center'
                                },
                                child: [
                                    $({
                                        tag: 'i',
                                        att: { className: `fas ${stat.icon}` },
                                        style: { color: stat.color, fontSize: '20px' }
                                    })
                                ]
                            })
                        ]
                    }),
                    $({
                        tag: 'div',
                        text: stat.value,
                        style: { color: '#1a2a3a', fontSize: '32px', fontWeight: '700', letterSpacing: '-0.5px' },
                        att: { className: 'stat-value' }
                    }),
                    $({
                        tag: 'div',
                        style: { marginTop: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
                        child: [
                            $({
                                tag: 'span',
                                text: stat.description,
                                style: { color: '#8a9aa8', fontSize: '12px', fontWeight: '400' }
                            })
                        ]
                    })
                ]
            })
            statsContainer.appendChild(card)
        })

        const tableContainer = $({
            tag: 'div',
            style: {
                backgroundColor: '#ffffff',
                borderRadius: '20px',
                overflow: 'auto',
                border: '1px solid #e8ecf0',
                boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
            }
        })

        const table = $({
            tag: 'table',
            style: {
                width: '100%',
                borderCollapse: 'collapse',
                minWidth: '1200px'
            },
            elementHandler: (el) => { documentsTable = el }
        })

        const thead = $({ tag: 'thead' })
        const headerRow = $({
            tag: 'tr',
            style: {
                backgroundColor: '#f8fafc',
                borderBottom: '1px solid #e8ecf0'
            }
        })

        const columns = ['Event Name', 'Status', 'Title', 'Category', 'Presenter', 'Author', 'Co-Authors', 'Attachments', 'Actions']

        columns.forEach(col => {
            headerRow.appendChild($({
                tag: 'th',
                text: col,
                style: {
                    padding: '18px 16px',
                    textAlign: 'left',
                    color: '#475569',
                    fontSize: '13px',
                    fontWeight: '600',
                    whiteSpace: 'nowrap',
                    letterSpacing: '0.3px',
                    textTransform: 'uppercase'
                }
            }))
        })

        thead.appendChild(headerRow)
        table.appendChild(thead)

        const tbody = $({ tag: 'tbody' })
        table.appendChild(tbody)

        const loadingRow = $({ tag: 'tr', att: { className: 'loading-row' } })
        const loadingCell = $({
            tag: 'td',
            att: { colSpan: columns.length },
            style: { padding: '60px', textAlign: 'center', color: '#666' }
        })
        loadingCell.appendChild($({ tag: 'i', att: { className: 'fas fa-spinner fa-pulse' }, style: { fontSize: '32px', display: 'block', marginBottom: '16px' } }))
        loadingCell.appendChild($({ tag: 'div', text: 'Loading documents...', style: { fontSize: '14px' } }))
        loadingRow.appendChild(loadingCell)
        tbody.appendChild(loadingRow)

        tableContainer.appendChild(table)

        container.appendChild(header)
        container.appendChild(statsContainer)
        container.appendChild(tableContainer)



        const showEmptyState = () => {
            const emptyRow = $({ tag: 'tr', att: { className: 'empty-state-row' } })
            const emptyCell = $({
                tag: 'td',
                att: { colSpan: columns.length },
                style: { padding: '60px', textAlign: 'center', color: '#666' }
            })
            emptyCell.appendChild($({ tag: 'i', att: { className: 'fas fa-folder-open' }, style: { fontSize: '48px', display: 'block', marginBottom: '16px' } }))
            emptyCell.appendChild($({ tag: 'div', text: 'No documents yet', style: { fontSize: '16px', marginBottom: '8px' } }))
            emptyCell.appendChild($({ tag: 'div', text: 'Click the "Upload Document" button to get started', style: { fontSize: '14px' } }))
            emptyRow.appendChild(emptyCell)
            tbody.appendChild(emptyRow)
        }

        const loadDocuments = async () => {
            try {
                // Show loading state
                tbody.innerHTML = ''
                const loadingRow = $({ tag: 'tr', att: { className: 'loading-row' } })
                const loadingCell = $({
                    tag: 'td',
                    att: { colSpan: columns.length },
                    style: { padding: '60px', textAlign: 'center', color: '#666' }
                })
                loadingCell.appendChild($({ tag: 'i', att: { className: 'fas fa-spinner fa-pulse' }, style: { fontSize: '32px', display: 'block', marginBottom: '16px' } }))
                loadingCell.appendChild($({ tag: 'div', text: 'Loading documents...', style: { fontSize: '14px' } }))
                loadingRow.appendChild(loadingCell)
                tbody.appendChild(loadingRow)

                const form = new FormData()
                form.append('researchReviewed', 'true')

                const response = await fetch('/uploadFacultyDocs', {
                    method: 'POST',
                    body: form
                })

                if (response.ok) {
                    const data = await response.text().then(text => text ? JSON.parse(text) : {})

                    tbody.innerHTML = ''

                    if (data.list && Array.isArray(data.list) && data.list.length > 0) {
                        let totalDocs = 0
                        let pendingCount = 0
                        let acceptedCount = 0
                        let rejectedCount = 0

                        // Loop through each endorsement (which contains ResearchDocs)
                        data.list.forEach(endorsement => {
                            // Check if this endorsement has ResearchDocs
                            if (endorsement.ResearchDocs && Array.isArray(endorsement.ResearchDocs)) {
                                endorsement.ResearchDocs.forEach(researchDoc => {
                                    // Count each research document
                                    totalDocs++

                                    // Determine status from the researchDoc status
                                    const status = (researchDoc.status || '').toLowerCase().trim()
                                    
                                    // Count statuses based on researchDoc.status
                                    if (status === 'rejected') {
                                        rejectedCount++
                                    } else if (status === 'accepted') {
                                        acceptedCount++
                                    } else {
                                        pendingCount++
                                    }

                                    // Parse co-authors
                                    let coAuthors = []
                                    if (researchDoc.coauthor) {
                                        try {
                                            coAuthors = JSON.parse(researchDoc.coauthor)
                                        } catch (e) {
                                            coAuthors = []
                                        }
                                    }

                                    const titleChanged = parseInt(researchDoc.title_changed) === 1
                                    const finalSymposiumTitle = researchDoc.final_symposium_title || null
                                    const originalTitle = researchDoc.original_title || researchDoc.title || '—'
                                    let displayTitle = researchDoc.title || '—'

                                    if (titleChanged && finalSymposiumTitle) {
                                        displayTitle = finalSymposiumTitle
                                    }

                                    // Build document object
                                    const documentObj = {
                                        id: researchDoc.docId,
                                        paper_trail_no: researchDoc.paper_trail_no || '',
                                        eventName: endorsement.eventType || '—',
                                        event_id: researchDoc.event_id || null,
                                        title: displayTitle,
                                        original_title: originalTitle,
                                        final_symposium_title: finalSymposiumTitle,
                                        title_changed: titleChanged ? 1 : 0,
                                        category: researchDoc.category || '—',
                                        presenter: researchDoc.presenter || '—',
                                        author: researchDoc.author || '—',
                                        coAuthors: coAuthors,
                                        status: researchDoc.status || 'pending',
                                        revision_status: researchDoc.revision_status || null,
                                        revision_count: researchDoc.revision_count || 0,
                                        revised_title: researchDoc.revised_title || null,
                                        researchFile: researchDoc.researchFile || researchDoc.drive_view_url || '—',
                                        programFile: researchDoc.program_drive_view_url || '—',
                                        endorsementFile: endorsement.endorsementFile || '—',
                                        certificateFile: researchDoc.certificate_drive_view_url || '—',
                                        title_certificate_view_url: researchDoc.title_certificate_view_url || null,
                                        drive_file_id: researchDoc.drive_file_id,
                                        drive_view_url: researchDoc.drive_view_url,
                                        endorsement_id: endorsement.id,
                                        campus: researchDoc.campus || '',
                                        center: researchDoc.center || '',
                                        date: endorsement.date,
                                        date_started: researchDoc.date_started || null,
                                        date_completed: researchDoc.date_completed || null,
                                        program_drive_view_url: researchDoc.program_drive_view_url,
                                        local_inhouse: researchDoc.local_inhouse,
                                        local_program_file_view_url: researchDoc.local_program_file_view_url,
                                        local_certificate_file_view_url: researchDoc.local_certificate_file_view_url
                                    }

                                    const row = createTableRow(documentObj)
                                    tbody.appendChild(row)
                                })
                            }
                        })

                        // Update stats with the correct counts
                        updateStatsFromData(totalDocs, pendingCount, acceptedCount, rejectedCount)
                        applyCurrentFilter()
                        
                        if (totalDocs === 0) {
                            showEmptyState()
                        }
                    } else {
                        showEmptyState()
                    }
                } else {
                    throw new Error(`HTTP error! Status: ${response.status}`)
                }
            } catch (error) {
                console.error('Error loading documents:', error)
                tbody.innerHTML = ''
                const errorRow = $({ tag: 'tr' })
                const errorCell = $({
                    tag: 'td',
                    att: { colSpan: columns.length },
                    style: { padding: '60px', textAlign: 'center', color: '#f44336' }
                })
                errorCell.appendChild($({ tag: 'i', att: { className: 'fas fa-exclamation-triangle' }, style: { fontSize: '48px', display: 'block', marginBottom: '16px' } }))
                errorCell.appendChild($({ tag: 'div', text: 'Error loading documents', style: { fontSize: '16px', marginBottom: '8px' } }))
                errorCell.appendChild($({ tag: 'div', text: error.message, style: { fontSize: '14px' } }))
                errorRow.appendChild(errorCell)
                tbody.appendChild(errorRow)
            }
        }

        setTimeout(() => {
            loadDocuments()
        }, 100)
        window.refreshDocumentsTable = loadDocuments

        return container
    }

    return createMainUI()
}