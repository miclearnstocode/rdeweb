import { $, Waiting } from "../../../lib/lib.js"
import { Publication } from "./publication.js";
import { PresentationResearch } from "./presentationResearch.js";
import { PatentUM } from "./patentUM.js";

export const QuarterlyMonitoringComponent = ({ submissionMode = false } = {}) => {
    let mainContainer
    let tableBody
    let scrollContainer
    let modalElement = null
    let loadingElement = null
    let monitoringData = []
    let filteredData = []
    let currentQuarter = 'Q1'
    let currentYear = String(new Date().getFullYear())
    let currentCategory = 'All Categories'
    let currentCenter = 'All Centers'
    let currentCampus = 'All Campuses'
    let isLoading = false
    let hasMore = true
    let nextCursor = null
    let totalCount = 0
    let initialLoadDone = false
    let searchMode = false
    let searchTerm = ''
    let searchCursor = null
    let searchHasMore = true

    let currentStats = {
        totalOngoing: 0,
        completed: 0,
        publications: 0,
        presentations: 0,
        assets: 0,
        collaborations: 0,
        activityConducted: 0
    }

    const quarters = [
        { value: 'Q1', label: 'Q1 (Jan-Mar)' },
        { value: 'Q2', label: 'Q2 (Apr-Jun)' },
        { value: 'Q3', label: 'Q3 (Jul-Sep)' },
        { value: 'Q4', label: 'Q4 (Oct-Dec)' }
    ]

    let years = ['2023', '2024', '2025', '2026']

    const fetchAvailableYears = async () => {
        try {
            const formData = new FormData()
            formData.append('action', 'fetch_years')
            const response = await fetch('/quarterlyMonitoring', {
                method: 'POST',
                body: formData
            })
            const result = await response.json()
            if (result.success && result.years && result.years.length > 0) {
                years = result.years
                // If currentYear is not in the list, pick the latest
                if (!years.includes(currentYear)) {
                    currentYear = years[0]
                }
                updateYearSelect()
            }
        } catch (error) {
            console.error('Error fetching years:', error)
        }
    }

    const updateYearSelect = () => {
        const yearSelect = document.querySelector('.year-select')
        if (yearSelect) {
            yearSelect.innerHTML = ''
            years.forEach(y => {
                const opt = document.createElement('option')
                opt.value = y
                opt.text = y
                opt.selected = (y === currentYear)
                yearSelect.appendChild(opt)
            })
        }
    }

    const categories = [
        'All Categories',
        'Social Science',
        'Natural / Biological',
        'Food',
        'Development',
        'Extension',
        'Agricultural Machinery',
        'Industrial',
        'Engineering',
        'Information Technology'
    ]

    const centers = [
        'All Centers',
        'Crop Science Research & Developement Center (CSRDC)',
        'Livestock Research & Development Center (LRDC)',
        'Fisheries Research & Development Center (FRDC)',
        'Food and Industrial Technology Research & Development Center (FIRDC)',
        'Social Science Research & Development Center (SSRDC)',
        'Machinery and Agricultural Technology Engineering Center (MATEC)',
        'Coconut Research and Development Center (Coco RDC)',
        'Extension (Extension)'
    ]

    const campuses = [
        'All Campuses',
        'Roxas City Main',
        'Pilar',
        'Pontevedra',
        'Sigma',
        'Mambusao',
        'Burias',
        'Tapaz',
        'Dayao',
        'Dumarao'
    ]

    const showLoading = () => {
        if (!loadingElement) {
            loadingElement = Waiting()
            document.body.appendChild(loadingElement)
        }
    }

    const hideLoading = () => {
        if (loadingElement) {
            loadingElement.remove()
            loadingElement = null
        }
    }

    const fetchMonitoringData = async (cursor = null, direction = 'next', search = null, category = null, quarter = null, year = null, center = null, campus = null) => {
        if (isLoading) return

        if (!initialLoadDone) {
            await fetchAvailableYears()
            initialLoadDone = true
        }

        isLoading = true

        if (!cursor) {
            showLoading()
            if (!searchMode) {
                monitoringData = []
                filteredData = []
                hasMore = true
                nextCursor = null
            }
        }

        try {
            const formData = new FormData()

            // Determine which action to use
            if (submissionMode) {
                formData.append('action', 'fetch_user_monitoring')
                if (search || searchTerm) formData.append('search', search || searchTerm)
            } else if (searchMode || search) {
                formData.append('action', 'search_monitoring')
                if (search) {
                    formData.append('search', search)
                } else if (searchTerm) {
                    formData.append('search', searchTerm)
                }
            } else {
                formData.append('action', 'fetch')
            }

            if (cursor) {
                formData.append('cursor', cursor)
                formData.append('direction', direction)
            }

            const effectiveQuarter = quarter || currentQuarter
            const effectiveYear = year || currentYear
            const effectiveCategory = category || (currentCategory === 'All Categories' ? null : currentCategory)
            const effectiveCenter = center || (currentCenter === 'All Centers' ? null : currentCenter)
            const effectiveCampus = campus || (currentCampus === 'All Campuses' ? null : currentCampus)

            formData.append('quarter', effectiveQuarter)
            formData.append('year', effectiveYear)
            if (effectiveCategory) formData.append('category', effectiveCategory)
            if (effectiveCenter) formData.append('center', effectiveCenter)
            if (effectiveCampus) formData.append('campus', effectiveCampus)

            const response = await fetch('/quarterlyMonitoring', {
                method: 'POST',
                body: formData
            })

            // Check if response is ok
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`)
            }

            const text = await response.text()

            // Check if response is empty
            if (!text || text.trim() === '') {
                console.warn('Empty response from server')
                if (!cursor) {
                    showEmptyState()
                }
                return
            }

            let result
            try {
                result = JSON.parse(text)
            } catch (e) {
                console.error('Failed to parse JSON:', text.substring(0, 200))
                throw new Error('Invalid JSON response from server')
            }

            if (result.success) {
                const newData = result.data || []

                if (!cursor) {
                    // First page - replace data
                    if (searchMode) {
                        monitoringData = newData
                        filteredData = newData
                        searchCursor = result.pagination?.next_cursor || null
                        searchHasMore = result.pagination?.has_more || false
                    } else {
                        monitoringData = newData
                        filteredData = newData
                        nextCursor = result.pagination?.next_cursor || null
                        hasMore = result.pagination?.has_more || false
                    }

                    if (result.summary) {
                        currentStats = {
                            ...currentStats,
                            publications: result.summary.publications || 0,
                            presentations: result.summary.presentations || 0,
                            assets: result.summary.assets || 0,
                            collaborations: result.summary.collaborations || 0,
                            activityConducted: result.summary.activityConducted || 0,
                            totalOngoing: result.summary.totalOngoing || 0,
                            completed: result.summary.completed || 0
                        }
                        totalCount = result.summary.totalOngoing || 0
                        updateStats()
                    }
                } else {
                    if (direction === 'next') {
                        monitoringData = [...monitoringData, ...newData]
                        filteredData = [...filteredData, ...newData]
                    } else {
                        monitoringData = [...newData, ...monitoringData]
                        filteredData = [...newData, ...filteredData]
                    }

                    if (searchMode) {
                        searchCursor = result.pagination?.next_cursor || null
                        searchHasMore = result.pagination?.has_more || false
                    } else {
                        nextCursor = result.pagination?.next_cursor || null
                        hasMore = result.pagination?.has_more || false
                    }
                }

                updateTableWithData()
                updateRecordCount()

                // Maintain scroll position when loading previous
                if (direction === 'prev' && cursor && tableBody?.firstChild) {
                    setTimeout(() => {
                        tableBody.firstChild.scrollIntoView({ behavior: 'auto', block: 'start' })
                    }, 100)
                }
            } else {
                console.error('Server returned error:', result.message)
                if (!cursor) {
                    showEmptyState()
                }
            }
        } catch (error) {
            console.error('Error fetching monitoring data:', error)
            if (!cursor) {
                showEmptyState()
                showNotification('Failed to load data. Please check your connection.', 'error')
            }
        } finally {
            isLoading = false
            hideLoading()
            initialLoadDone = true
        }
    }

    const handleScroll = () => {
        if (!scrollContainer || isLoading) return

        const { scrollTop, scrollHeight, clientHeight } = scrollContainer

        if (scrollHeight - scrollTop - clientHeight < 300) {
            if (searchMode && searchHasMore && !isLoading && searchCursor) {
                fetchMonitoringData(searchCursor, 'next', searchTerm, null, null, null)
            } else if (!searchMode && hasMore && !isLoading && nextCursor) {
                const category = currentCategory === 'All Categories' ? null : currentCategory
                fetchMonitoringData(nextCursor, 'next', null, category, currentQuarter, currentYear)
            }
        }
    }

    const updateStats = () => {
        if (!mainContainer) return

        const statValues = mainContainer.querySelectorAll('.stat-value')
        if (statValues.length >= 5) {
            statValues[0].textContent = currentStats.publications || 0
            statValues[1].textContent = currentStats.presentations || 0
            statValues[2].textContent = currentStats.assets || 0
            statValues[3].textContent = currentStats.collaborations || 0
            statValues[4].textContent = currentStats.activityConducted || 0
        }

        const ongoingEl = document.getElementById('ongoing-stat-value')
        const completedEl = document.getElementById('completed-stat-value')
        if (ongoingEl) ongoingEl.textContent = currentStats.totalOngoing ?? 0
        if (completedEl) completedEl.textContent = currentStats.completed ?? 0
    }

    const updateRecordCount = () => {
        if (!mainContainer) return
        const recordCount = mainContainer.querySelector('.record-count')
        if (recordCount) {
            recordCount.textContent = `${filteredData.length} of ${totalCount} records`
        }
    }

    const updateTableWithData = () => {
        if (!tableBody) return

        tableBody.innerHTML = ''

        if (filteredData.length === 0) {
            showEmptyState()
            return
        }

        filteredData.forEach((item, index) => {
            tableBody.appendChild(createDataRow(item, index + 1))
        })
    }

    const showEmptyState = () => {
        if (!tableBody) return

        tableBody.innerHTML = ''

        // Get the actual column count from the table header
        const headerRow = document.querySelector('.monitoring-container thead tr')
        let columnCount = 12 // Default fallback
        
        if (headerRow) {
            const headerCells = headerRow.querySelectorAll('th')
            if (headerCells.length > 0) {
                columnCount = headerCells.length
            }
        }

        const emptyState = $({
            tag: 'tr',
            style: {
                backgroundColor: '#ffffff'
            },
            child: [
                $({
                    tag: 'td',
                    att: { colSpan: columnCount },
                    style: {
                        padding: '0',
                        border: 'none',
                        backgroundColor: '#ffffff',
                        textAlign: 'center',
                        verticalAlign: 'middle',
                        height: '400px'
                    },
                    child: [
                        $({
                            tag: 'div',
                            att: { className: 'empty-state' },
                            style: {
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                width: '100%',
                                height: '100%',
                                color: '#6c757d',
                                fontFamily: 'Segoe UI, sans-serif'
                            },
                            child: [
                                // Icon container with multiple icons
                                $({
                                    tag: 'div',
                                    style: {
                                        position: 'relative',
                                        width: '120px',
                                        height: '120px',
                                        marginBottom: '24px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center'
                                    },
                                    child: [
                                        $({
                                            tag: 'span',
                                            att: { className: 'fa-solid fa-chart-line' },
                                            style: {
                                                fontSize: '80px',
                                                color: '#0d6efd',
                                                opacity: 0.15,
                                                position: 'absolute',
                                                left: '0',
                                                top: '0'
                                            }
                                        }),
                                        $({
                                            tag: 'span',
                                            att: { className: 'fa-solid fa-clipboard-list' },
                                            style: {
                                                fontSize: '50px',
                                                color: '#28a745',
                                                opacity: 0.2,
                                                position: 'absolute',
                                                right: '-10px',
                                                bottom: '-10px'
                                            }
                                        }),
                                        $({
                                            tag: 'span',
                                            att: { className: 'fa-solid fa-chart-simple' },
                                            style: {
                                                fontSize: '40px',
                                                color: '#fd7e14',
                                                opacity: 0.2,
                                                position: 'absolute',
                                                left: '-15px',
                                                bottom: '0'
                                            }
                                        })
                                    ]
                                }),
                                // Title
                                $({
                                    tag: 'div',
                                    text: submissionMode ? 'No Quarterly Monitoring Projects Found' : 'No Monitoring Data Found',
                                    style: {
                                        fontSize: '24px',
                                        marginBottom: '12px',
                                        fontWeight: '600',
                                        color: '#212529',
                                        letterSpacing: '0.5px'
                                    }
                                }),
                                // Subtitle
                                $({
                                    tag: 'div',
                                    text: submissionMode
                                        ? 'No quarterly monitoring projects are available for your account and selected year.'
                                        : 'Click the Actions to edit project monitoring details',
                                    style: {
                                        fontSize: '14px',
                                        color: '#6c757d',
                                        textAlign: 'center',
                                        maxWidth: '500px',
                                        lineHeight: '1.6'
                                    }
                                }),
                                // Helpful tips
                                $({
                                    tag: 'div',
                                    style: {
                                        marginTop: '20px',
                                        display: 'flex',
                                        gap: '8px',
                                        flexWrap: 'wrap',
                                        justifyContent: 'center'
                                    },
                                    child: [
                                        $({
                                            tag: 'span',
                                            style: {
                                                display: 'inline-block',
                                                padding: '4px 14px',
                                                backgroundColor: '#f8f9fa',
                                                border: '1px solid #dee2e6',
                                                borderRadius: '20px',
                                                fontSize: '12px',
                                                color: '#6c757d'
                                            },
                                            text: '💡 Tip: Try adjusting your filters'
                                        }),
                                        $({
                                            tag: 'span',
                                            style: {
                                                display: 'inline-block',
                                                padding: '4px 14px',
                                                backgroundColor: '#f8f9fa',
                                                border: '1px solid #dee2e6',
                                                borderRadius: '20px',
                                                fontSize: '12px',
                                                color: '#6c757d'
                                            },
                                            text: '📋 Select a different quarter or year'
                                        })
                                    ]
                                })
                            ]
                        })
                    ]
                })
            ]
        })

        tableBody.appendChild(emptyState)
    }

    const getQuarterData = (item, quarter) => {
        const quartersMap = item.quarters || {}
        return quartersMap[quarter.toLowerCase()] || {}
    }

    const formatDate = (dateString) => {
        if (!dateString || dateString === '—' || dateString === '0000-00-00') return '—'
        try {
            const date = new Date(dateString)
            if (isNaN(date.getTime())) return dateString
            return date.toLocaleDateString('en-US', {
                month: 'long',
                day: 'numeric',
                year: 'numeric'
            })
        } catch (e) {
            return dateString
        }
    }

    const createDataRow = (item, rowNumber) => {
        const cells = []

        // Fixed columns (6 columns)
        const fixedValues = [
            rowNumber.toString(),
            item.title || '—',
            item.researchers || '—',
            formatDate(item.startDate),
            item.fundSource || '—',
            item.location || '—'
        ]

        fixedValues.forEach((value, index) => {
            const align = index === 0 ? 'center' : (index === 1 || index === 2 || index === 4 || index === 5 ? 'left' : 'center')
            cells.push(
                $({
                    tag: 'td',
                    style: {
                        padding: '12px 8px',
                        fontSize: '13px',
                        color: '#212529',
                        border: '1px solid #f1f3f5',
                        whiteSpace: 'normal',
                        wordBreak: 'break-word',
                        fontFamily: 'Segoe UI, sans-serif',
                        lineHeight: '1.5',
                        verticalAlign: 'top',
                        textAlign: align,
                        backgroundColor: '#ffffff'
                    },
                    text: value
                })
            )
        })

        // Quarter data - show selected quarter
        const displayQuarters = [currentQuarter.toLowerCase()]
        const subFields = [
            { key: 'completion', align: 'center' },
            { key: 'status', align: 'center' },
            { key: 'remarks', align: 'left' },
            { key: 'measures', align: 'left' }
        ]

        displayQuarters.forEach(quarter => {
            const quarterData = getQuarterData(item, quarter.toUpperCase())

            subFields.forEach(field => {
                let value = '—'
                let cellStyle = {
                    padding: '12px 8px',
                    fontSize: '13px',
                    color: '#212529',
                    border: '1px solid #f1f3f5',
                    whiteSpace: 'normal',
                    wordBreak: 'break-word',
                    fontFamily: 'Segoe UI, sans-serif',
                    lineHeight: '1.5',
                    verticalAlign: 'top',
                    textAlign: field.align,
                    backgroundColor: '#ffffff'
                }

                if (field.key === 'completion') {
                    value = quarterData.completion ? `${quarterData.completion}%` : '—'
                    if (quarterData.completion) {
                        const completion = parseFloat(quarterData.completion)
                        if (completion >= 80) {
                            cellStyle.backgroundColor = '#e8f5e9'
                            cellStyle.color = '#2e7d32'
                            cellStyle.fontWeight = '600'
                        } else if (completion >= 50) {
                            cellStyle.backgroundColor = '#fff3e0'
                            cellStyle.color = '#e65100'
                        } else if (completion >= 25) {
                            cellStyle.backgroundColor = '#fce4ec'
                            cellStyle.color = '#c62828'
                        } else if (completion > 0) {
                            cellStyle.backgroundColor = '#f5f5f5'
                            cellStyle.color = '#6c757d'
                        }
                    }
                } else if (field.key === 'status') {
                    value = quarterData.status || '—'
                    if (quarterData.status) {
                        const statusColors = {
                            'Completed': '#2e7d32',
                            'On Track': '#0d6efd',
                            'Delayed': '#c62828',
                            'Not Started': '#6c757d',
                            'On Hold': '#e65100'
                        }
                        cellStyle.color = statusColors[quarterData.status] || '#212529'
                        cellStyle.fontWeight = '600'
                    }
                } else if (field.key === 'remarks') {
                    value = quarterData.remarks || '—'
                } else if (field.key === 'measures') {
                    value = quarterData.measures || '—'
                }

                cells.push($({ tag: 'td', style: cellStyle, text: value }))
            })
        })

        // Actions cell
        cells.push(
            $({
                tag: 'td',
                style: {
                    padding: '12px 8px',
                    textAlign: 'center',
                    border: '1px solid #f1f3f5',
                    verticalAlign: 'middle',
                    backgroundColor: '#ffffff'
                },
                child: [createActionButtons(item)]
            })
        )

        // Remarks / Official Completion button cell
        cells.push(
            $({
                tag: 'td',
                style: {
                    padding: '12px 8px',
                    textAlign: 'center',
                    border: '1px solid #f1f3f5',
                    verticalAlign: 'middle',
                    backgroundColor: '#ffffff'
                },
                child: [
                    $({
                        tag: 'button',
                        att: submissionMode ? { disabled: true } : {},
                        text: submissionMode
                            ? ({ pending: 'Pending Review', accepted: 'Accepted', rejected: 'Rejected' }[item.submissionStatus] || 'Not Submitted')
                            : (item.readyForSymposium ? 'Ready for Official Completion' : 'Mark as Ready'),
                        title: submissionMode && item.rejectionReason
                            ? item.rejectionReason
                            : (submissionMode ? 'RDE Office review status' : ''),
                        style: {
                            padding: '6px 12px',
                            backgroundColor: submissionMode
                                ? ({ pending: '#fff3cd', accepted: '#d1e7dd', rejected: '#f8d7da' }[item.submissionStatus] || '#f8f9fa')
                                : (item.readyForSymposium ? '#28a745' : 'transparent'),
                            border: submissionMode ? '1px solid #dee2e6' : (item.readyForSymposium ? 'none' : '1px solid #28a745'),
                            borderRadius: '6px',
                            color: submissionMode
                                ? ({ pending: '#664d03', accepted: '#0f5132', rejected: '#842029' }[item.submissionStatus] || '#495057')
                                : (item.readyForSymposium ? '#ffffff' : '#28a745'),
                            fontSize: '11px',
                            fontWeight: '600',
                            cursor: submissionMode ? 'default' : 'pointer',
                            transition: 'all 0.2s ease'
                        },
                        event: {
                            type: 'click',
                            method: (e) => {
                                e.stopPropagation()
                                if (submissionMode) return
                                markReadyForSymposium(item)
                            }
                        },
                        event2: {
                            type: 'mouseenter',
                            method: (e) => {
                                if (!submissionMode && !item.readyForSymposium) {
                                    e.target.style.backgroundColor = '#28a745'
                                    e.target.style.color = '#ffffff'
                                }
                            }
                        },
                        event3: {
                            type: 'mouseleave',
                            method: (e) => {
                                if (!submissionMode && !item.readyForSymposium) {
                                    e.target.style.backgroundColor = 'transparent'
                                    e.target.style.color = '#28a745'
                                }
                            }
                        }
                    })
                ]
            })
        )

        return $({
            tag: 'tr',
            style: {
                backgroundColor: '#ffffff',
                transition: 'all 0.2s ease'
            },
            child: cells,
            event: {
                type: 'mouseenter',
                method: (e) => {
                    e.currentTarget.style.backgroundColor = '#f8f9fa'
                }
            },
            event2: {
                type: 'mouseleave',
                method: (e) => {
                    e.currentTarget.style.backgroundColor = '#ffffff'
                }
            }
        })
    }

    const createActionButtons = (item) => {
        if (!submissionMode) {
            return $({
                tag: 'button',
                text: 'Review',
                att: { type: 'button' },
                title: `Review reports for ${item.title || 'this project'}`,
                style: {
                    padding: '7px 12px',
                    border: '1px solid #0d6efd',
                    borderRadius: '7px',
                    backgroundColor: '#ffffff',
                    color: '#0d6efd',
                    fontSize: '12px',
                    fontWeight: '600',
                    cursor: 'pointer'
                },
                event: {
                    type: 'click',
                    method: (event) => {
                        event.stopPropagation()
                        openSubmissionReview()
                    }
                }
            })
        }

        return $({
            tag: 'div',
            style: {
                display: 'flex',
                gap: '8px',
                justifyContent: 'center'
            },
            child: [
                $({
                    tag: 'span',
                    att: { className: 'fa-solid fa-pen' },
                    style: {
                        color: submissionMode && item.submissionStatus === 'pending' ? '#adb5bd' : '#6c757d',
                        cursor: submissionMode && item.submissionStatus === 'pending' ? 'not-allowed' : 'pointer',
                        padding: '8px',
                        borderRadius: '50%',
                        fontSize: '16px',
                        transition: 'all 0.2s ease',
                        backgroundColor: 'transparent',
                        width: '32px',
                        height: '32px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                    },
                    title: submissionMode
                        ? (item.submissionStatus === 'pending' ? 'Submission pending review' : item.submissionStatus === 'rejected' ? 'Resubmit rejected report' : 'Submit quarterly report')
                        : 'Edit',
                    event: {
                        type: 'click',
                        method: (e) => {
                            e.stopPropagation()
                            if (submissionMode && item.submissionStatus === 'pending') {
                                showNotification('This quarter is pending RDE Office review', 'info')
                                return
                            }
                            openEditModal(item)
                        }
                    },
                    event2: {
                        type: 'mouseenter',
                        method: (e) => {
                            e.target.style.backgroundColor = '#f8f9fa'
                            e.target.style.color = '#0d6efd'
                            e.target.style.border = '1px solid #dee2e6'
                        }
                    },
                    event3: {
                        type: 'mouseleave',
                        method: (e) => {
                            e.target.style.backgroundColor = 'transparent'
                            e.target.style.color = '#6c757d'
                            e.target.style.border = 'none'
                        }
                    }
                })
            ]
        })
    }

    const markReadyForSymposium = async (item) => {
        try {
            showLoading()
            const formData = new FormData()
            formData.append('action', 'markReadyForSymposium')
            formData.append('projectId', item.id)
            formData.append('isReady', !item.readyForSymposium)

            const response = await fetch('/quarterlyMonitoring', {
                method: 'POST',
                body: formData
            })

            const result = await response.json()

            if (result.success) {
                // Refresh data
                await refreshData()
                showNotification('Symposium status updated', 'success')
            } else {
                showNotification('Failed to update symposium status', 'error')
            }
        } catch (error) {
            console.error('Error updating symposium status:', error)
            showNotification('Error connecting to server', 'error')
        } finally {
            hideLoading()
        }
    }

    const openEditModal = (item) => {
        renderModal(item)
    }

    const closeModal = () => {
        if (modalElement) {
            modalElement.remove()
            modalElement = null
        }
    }

    const renderModal = (item) => {
        if (modalElement) {
            modalElement.remove()
        }

        // Get current quarter data
        const currentQData = getQuarterData(item, currentQuarter)

        modalElement = $({
            tag: 'div',
            style: {
                position: 'fixed',
                top: '0',
                left: '0',
                width: '100%',
                height: '100%',
                backgroundColor: 'rgba(0, 0, 0, 0.5)',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                zIndex: '1000',
                fontFamily: 'Segoe UI, sans-serif',
                backdropFilter: 'blur(4px)'
            },
            child: [
                $({
                    tag: 'div',
                    style: {
                        backgroundColor: '#ffffff',
                        borderRadius: '16px',
                        width: '700px',
                        maxWidth: '95%',
                        maxHeight: '90%',
                        overflow: 'auto',
                        boxShadow: '0 20px 60px rgba(0, 0, 0, 0.15)',
                        border: '1px solid #e9ecef'
                    },
                    child: [
                        // Modal header
                        $({
                            tag: 'div',
                            style: {
                                padding: '24px 28px',
                                borderBottom: '1px solid #e9ecef',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                position: 'sticky',
                                top: '0',
                                backgroundColor: '#ffffff',
                                zIndex: '1',
                                borderRadius: '16px 16px 0 0'
                            },
                            child: [
                                $({
                                    tag: 'h2',
                                    text: `${submissionMode ? 'Submit' : 'Edit'} Quarterly Report - ${currentQuarter} ${currentYear}`,
                                    style: {
                                        margin: '0',
                                        fontSize: '18px',
                                        fontWeight: '600',
                                        color: '#212529'
                                    }
                                }),
                                $({
                                    tag: 'span',
                                    att: { className: 'fa-solid fa-times' },
                                    style: {
                                        fontSize: '20px',
                                        color: '#6c757d',
                                        cursor: 'pointer',
                                        padding: '8px',
                                        borderRadius: '8px',
                                        transition: 'all 0.2s ease'
                                    },
                                    event: {
                                        type: 'click',
                                        method: closeModal
                                    },
                                    elementHandler: (el) => {
                                        el.addEventListener('mouseenter', () => {
                                            el.style.color = '#212529';
                                            el.style.backgroundColor = '#f8f9fa';
                                        });
                                        el.addEventListener('mouseleave', () => {
                                            el.style.color = '#6c757d';
                                            el.style.backgroundColor = 'transparent';
                                        });
                                    }
                                })
                            ]
                        }),
                        // Modal body
                        $({
                            tag: 'form',
                            att: { id: 'monitoring-form' },
                            style: {
                                padding: '28px'
                            },
                            child: [
                                // Hidden fields
                                $({
                                    tag: 'input',
                                    att: {
                                        type: 'hidden',
                                        name: 'project_id',
                                        value: item.id || ''
                                    }
                                }),
                                $({
                                    tag: 'input',
                                    att: {
                                        type: 'hidden',
                                        name: 'quarter',
                                        value: currentQuarter
                                    }
                                }),
                                $({
                                    tag: 'input',
                                    att: {
                                        type: 'hidden',
                                        name: 'year',
                                        value: currentYear
                                    }
                                }),

                                // Project Title (readonly)
                                $({
                                    tag: 'div',
                                    style: { marginBottom: '20px' },
                                    child: [
                                        $({
                                            tag: 'label',
                                            text: 'Project Title',
                                            style: {
                                                display: 'block',
                                                marginBottom: '6px',
                                                color: '#495057',
                                                fontSize: '13px',
                                                fontWeight: '600'
                                            }
                                        }),
                                        $({
                                            tag: 'input',
                                            att: {
                                                type: 'text',
                                                value: item.title || '',
                                                readonly: true
                                            },
                                            style: {
                                                width: '100%',
                                                padding: '10px 14px',
                                                backgroundColor: '#f8f9fa',
                                                border: '1px solid #dee2e6',
                                                borderRadius: '8px',
                                                color: '#495057',
                                                fontSize: '14px',
                                                outline: 'none',
                                                cursor: 'default'
                                            }
                                        })
                                    ]
                                }),

                                // Researchers (readonly)
                                $({
                                    tag: 'div',
                                    style: { marginBottom: '20px' },
                                    child: [
                                        $({
                                            tag: 'label',
                                            text: 'Researchers',
                                            style: {
                                                display: 'block',
                                                marginBottom: '6px',
                                                color: '#495057',
                                                fontSize: '13px',
                                                fontWeight: '600'
                                            }
                                        }),
                                        $({
                                            tag: 'input',
                                            att: {
                                                type: 'text',
                                                value: item.researchers || '',
                                                readonly: true
                                            },
                                            style: {
                                                width: '100%',
                                                padding: '10px 14px',
                                                backgroundColor: '#f8f9fa',
                                                border: '1px solid #dee2e6',
                                                borderRadius: '8px',
                                                color: '#495057',
                                                fontSize: '14px',
                                                outline: 'none',
                                                cursor: 'default'
                                            }
                                        })
                                    ]
                                }),

                                // Two-column layout for Start Date and Fund Source
                                $({
                                    tag: 'div',
                                    style: {
                                        display: 'grid',
                                        gridTemplateColumns: '1fr 1fr',
                                        gap: '16px',
                                        marginBottom: '20px'
                                    },
                                    child: [
                                        // Start Date
                                        $({
                                            tag: 'div',
                                            child: [
                                                $({
                                                    tag: 'label',
                                                    text: 'Start Date',
                                                    style: {
                                                        display: 'block',
                                                        marginBottom: '6px',
                                                        color: '#495057',
                                                        fontSize: '13px',
                                                        fontWeight: '600'
                                                    }
                                                }),
                                                $({
                                                    tag: 'input',
                                                    att: {
                                                        type: 'date',
                                                        name: 'startDate',
                                                        value: item.startDate || ''
                                                    },
                                                    style: {
                                                        width: '100%',
                                                        padding: '10px 14px',
                                                        backgroundColor: '#ffffff',
                                                        border: '1px solid #dee2e6',
                                                        borderRadius: '8px',
                                                        color: '#212529',
                                                        fontSize: '14px',
                                                        outline: 'none',
                                                        transition: 'all 0.2s ease'
                                                    },
                                                    elementHandler: (el) => {
                                                        el.addEventListener('focus', () => {
                                                            el.style.borderColor = '#0d6efd';
                                                            el.style.boxShadow = '0 0 0 3px rgba(13, 110, 253, 0.1)';
                                                        });
                                                        el.addEventListener('blur', () => {
                                                            el.style.borderColor = '#dee2e6';
                                                            el.style.boxShadow = 'none';
                                                        });
                                                    }
                                                })
                                            ]
                                        }),
                                        // Fund Source
                                        $({
                                            tag: 'div',
                                            child: [
                                                $({
                                                    tag: 'label',
                                                    text: 'Fund Source',
                                                    style: {
                                                        display: 'block',
                                                        marginBottom: '6px',
                                                        color: '#495057',
                                                        fontSize: '13px',
                                                        fontWeight: '600'
                                                    }
                                                }),
                                                $({
                                                    tag: 'div',
                                                    style: {
                                                        display: 'flex',
                                                        gap: '12px',
                                                        marginBottom: '8px',
                                                        flexWrap: 'wrap'
                                                    },
                                                    child: ['Campus', 'University', 'Others'].map(type => {
                                                        const isOthers = type === 'Others'
                                                        const currentValue = item.fundSource && item.fundSource !== '—' ? item.fundSource : ''
                                                        const isChecked = isOthers
                                                            ? (currentValue && currentValue !== 'Campus' && currentValue !== 'University')
                                                            : (currentValue === type)

                                                        return $({
                                                            tag: 'label',
                                                            style: {
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                gap: '8px',
                                                                color: '#212529',
                                                                fontSize: '14px',
                                                                cursor: 'pointer',
                                                                padding: '6px 12px',
                                                                borderRadius: '6px',
                                                                transition: 'all 0.2s ease',
                                                                backgroundColor: isChecked ? 'rgba(13, 110, 253, 0.1)' : 'transparent',
                                                                border: isChecked ? '1px solid #0d6efd' : '1px solid transparent'
                                                            },
                                                            child: [
                                                                $({
                                                                    tag: 'div',
                                                                    style: {
                                                                        width: '18px',
                                                                        height: '18px',
                                                                        borderRadius: '50%',
                                                                        border: `2px solid ${isChecked ? '#0d6efd' : '#ced4da'}`,
                                                                        display: 'flex',
                                                                        alignItems: 'center',
                                                                        justifyContent: 'center',
                                                                        transition: 'all 0.2s ease'
                                                                    },
                                                                    child: isChecked ? [
                                                                        $({
                                                                            tag: 'div',
                                                                            style: {
                                                                                width: '10px',
                                                                                height: '10px',
                                                                                borderRadius: '50%',
                                                                                backgroundColor: '#0d6efd'
                                                                            }
                                                                        })
                                                                    ] : []
                                                                }),
                                                                $({ tag: 'span', text: type }),
                                                                $({
                                                                    tag: 'input',
                                                                    att: {
                                                                        type: 'radio',
                                                                        name: 'fundSourceType',
                                                                        value: type,
                                                                        checked: isChecked,
                                                                        style: 'display: none'
                                                                    },
                                                                    event: {
                                                                        type: 'change',
                                                                        method: (e) => {
                                                                            const othersInput = document.getElementById('fund-source-others')
                                                                            const hiddenInput = document.getElementById('fund-source-hidden')
                                                                            // Update radio button visual styling
                                                                            const allLabels = document.querySelectorAll('#monitoring-form label[style*="cursor: pointer"]')
                                                                            allLabels.forEach(label => {
                                                                                label.style.backgroundColor = 'transparent'
                                                                                label.style.border = '1px solid transparent'
                                                                                const radioDiv = label.querySelector('div:first-child')
                                                                                if (radioDiv) {
                                                                                    radioDiv.style.borderColor = '#ced4da'
                                                                                    const innerDot = radioDiv.querySelector('div')
                                                                                    if (innerDot) innerDot.remove()
                                                                                }
                                                                            })
                                                                            // Style the selected radio
                                                                            const parentLabel = e.target.closest('label')
                                                                            if (parentLabel) {
                                                                                parentLabel.style.backgroundColor = 'rgba(13, 110, 253, 0.1)'
                                                                                parentLabel.style.border = '1px solid #0d6efd'
                                                                                const radioDiv = parentLabel.querySelector('div:first-child')
                                                                                if (radioDiv) {
                                                                                    radioDiv.style.borderColor = '#0d6efd'
                                                                                    if (!radioDiv.querySelector('div')) {
                                                                                        const dot = document.createElement('div')
                                                                                        dot.style.cssText = 'width: 10px; height: 10px; border-radius: 50%; background-color: #0d6efd;'
                                                                                        radioDiv.appendChild(dot)
                                                                                    }
                                                                                }
                                                                            }
                                                                            if (e.target.value === 'Others') {
                                                                                othersInput.style.display = 'block'
                                                                                hiddenInput.value = othersInput.value
                                                                            } else {
                                                                                othersInput.style.display = 'none'
                                                                                hiddenInput.value = e.target.value
                                                                            }
                                                                        }
                                                                    }
                                                                })
                                                            ],
                                                            elementHandler: (el) => {
                                                                el.addEventListener('mouseenter', () => {
                                                                    if (!el.querySelector('input').checked) {
                                                                        el.style.backgroundColor = '#f8f9fa';
                                                                        el.style.border = '1px solid #dee2e6';
                                                                    }
                                                                });
                                                                el.addEventListener('mouseleave', () => {
                                                                    if (!el.querySelector('input').checked) {
                                                                        el.style.backgroundColor = 'transparent';
                                                                        el.style.border = '1px solid transparent';
                                                                    }
                                                                });
                                                            }
                                                        })
                                                    })
                                                }),
                                                // Hidden input to hold the actual value sent to server
                                                $({
                                                    tag: 'input',
                                                    att: {
                                                        type: 'hidden',
                                                        id: 'fund-source-hidden',
                                                        name: 'fundSource',
                                                        value: item.fundSource && item.fundSource !== '—' ? item.fundSource : ''
                                                    }
                                                }),
                                                // Conditional text input for "Others"
                                                $({
                                                    tag: 'input',
                                                    att: {
                                                        id: 'fund-source-others',
                                                        type: 'text',
                                                        placeholder: 'Please specify...',
                                                        value: (item.fundSource && item.fundSource !== '—' && item.fundSource !== 'Campus' && item.fundSource !== 'University') ? item.fundSource : ''
                                                    },
                                                    style: {
                                                        display: (item.fundSource && item.fundSource !== '—' && item.fundSource !== 'Campus' && item.fundSource !== 'University') ? 'block' : 'none',
                                                        width: '100%',
                                                        padding: '10px 14px',
                                                        backgroundColor: '#ffffff',
                                                        border: '1px solid #dee2e6',
                                                        borderRadius: '8px',
                                                        color: '#212529',
                                                        fontSize: '14px',
                                                        outline: 'none',
                                                        marginTop: '8px',
                                                        transition: 'all 0.2s ease'
                                                    },
                                                    event: {
                                                        type: 'input',
                                                        method: (e) => {
                                                            document.getElementById('fund-source-hidden').value = e.target.value
                                                        }
                                                    },
                                                    elementHandler: (el) => {
                                                        el.addEventListener('focus', () => {
                                                            el.style.borderColor = '#0d6efd';
                                                            el.style.boxShadow = '0 0 0 3px rgba(13, 110, 253, 0.1)';
                                                        });
                                                        el.addEventListener('blur', () => {
                                                            el.style.borderColor = '#dee2e6';
                                                            el.style.boxShadow = 'none';
                                                        });
                                                    }
                                                })
                                            ]
                                        })
                                    ]
                                }),

                                // Location
                                $({
                                    tag: 'div',
                                    style: { marginBottom: '20px' },
                                    child: [
                                        $({
                                            tag: 'label',
                                            text: 'Location',
                                            style: {
                                                display: 'block',
                                                marginBottom: '6px',
                                                color: '#495057',
                                                fontSize: '13px',
                                                fontWeight: '600'
                                            }
                                        }),
                                        $({
                                            tag: 'input',
                                            att: {
                                                type: 'text',
                                                name: 'location',
                                                placeholder: 'Enter location...',
                                                value: item.location && item.location !== '—' ? item.location : ''
                                            },
                                            style: {
                                                width: '100%',
                                                padding: '10px 14px',
                                                backgroundColor: '#ffffff',
                                                border: '1px solid #dee2e6',
                                                borderRadius: '8px',
                                                color: '#212529',
                                                fontSize: '14px',
                                                outline: 'none',
                                                transition: 'all 0.2s ease'
                                            },
                                            elementHandler: (el) => {
                                                el.addEventListener('focus', () => {
                                                    el.style.borderColor = '#0d6efd';
                                                    el.style.boxShadow = '0 0 0 3px rgba(13, 110, 253, 0.1)';
                                                });
                                                el.addEventListener('blur', () => {
                                                    el.style.borderColor = '#dee2e6';
                                                    el.style.boxShadow = 'none';
                                                });
                                            }
                                        })
                                    ]
                                }),

                                // Two-column layout for Completion and Status
                                $({
                                    tag: 'div',
                                    style: {
                                        display: 'grid',
                                        gridTemplateColumns: '1fr 1fr',
                                        gap: '16px',
                                        marginBottom: '20px'
                                    },
                                    child: [
                                        // % of Completion
                                        $({
                                            tag: 'div',
                                            child: [
                                                $({
                                                    tag: 'label',
                                                    text: '% of Completion',
                                                    style: {
                                                        display: 'block',
                                                        marginBottom: '6px',
                                                        color: '#495057',
                                                        fontSize: '13px',
                                                        fontWeight: '600'
                                                    }
                                                }),
                                                $({
                                                    tag: 'input',
                                                    att: {
                                                        type: 'number',
                                                        name: 'completion',
                                                        step: '0.01',
                                                        min: '0',
                                                        max: '100',
                                                        placeholder: '0.00',
                                                        value: currentQData.completion || ''
                                                    },
                                                    style: {
                                                        width: '100%',
                                                        padding: '10px 14px',
                                                        backgroundColor: '#ffffff',
                                                        border: '1px solid #dee2e6',
                                                        borderRadius: '8px',
                                                        color: '#212529',
                                                        fontSize: '14px',
                                                        outline: 'none',
                                                        transition: 'all 0.2s ease'
                                                    },
                                                    elementHandler: (el) => {
                                                        el.addEventListener('focus', () => {
                                                            el.style.borderColor = '#0d6efd';
                                                            el.style.boxShadow = '0 0 0 3px rgba(13, 110, 253, 0.1)';
                                                        });
                                                        el.addEventListener('blur', () => {
                                                            el.style.borderColor = '#dee2e6';
                                                            el.style.boxShadow = 'none';
                                                        });
                                                    }
                                                })
                                            ]
                                        }),
                                        // Status
                                        $({
                                            tag: 'div',
                                            child: [
                                                $({
                                                    tag: 'label',
                                                    text: 'Status',
                                                    style: {
                                                        display: 'block',
                                                        marginBottom: '6px',
                                                        color: '#495057',
                                                        fontSize: '13px',
                                                        fontWeight: '600'
                                                    }
                                                }),
                                                $({
                                                    tag: 'select',
                                                    att: {
                                                        name: 'status'
                                                    },
                                                    style: {
                                                        width: '100%',
                                                        padding: '10px 14px',
                                                        backgroundColor: '#ffffff',
                                                        border: '1px solid #dee2e6',
                                                        borderRadius: '8px',
                                                        color: '#212529',
                                                        fontSize: '14px',
                                                        outline: 'none',
                                                        cursor: 'pointer',
                                                        transition: 'all 0.2s ease'
                                                    },
                                                    child: [
                                                        $({ tag: 'option', att: { value: '' }, text: '-- Select Status --' }),
                                                        $({ tag: 'option', att: { value: 'Not Started' }, text: 'Not Started' }),
                                                        $({ tag: 'option', att: { value: 'On Track' }, text: 'On Track' }),
                                                        $({ tag: 'option', att: { value: 'Delayed' }, text: 'Delayed' }),
                                                        $({ tag: 'option', att: { value: 'On Hold' }, text: 'On Hold' }),
                                                        $({ tag: 'option', att: { value: 'Completed' }, text: 'Completed' })
                                                    ],
                                                    elementHandler: (el) => {
                                                        el.addEventListener('focus', () => {
                                                            el.style.borderColor = '#0d6efd';
                                                            el.style.boxShadow = '0 0 0 3px rgba(13, 110, 253, 0.1)';
                                                        });
                                                        el.addEventListener('blur', () => {
                                                            el.style.borderColor = '#dee2e6';
                                                            el.style.boxShadow = 'none';
                                                        });
                                                    }
                                                })
                                            ]
                                        })
                                    ]
                                }),

                                // Remarks (Problems Encountered)
                                $({
                                    tag: 'div',
                                    style: { marginBottom: '20px' },
                                    child: [
                                        $({
                                            tag: 'label',
                                            text: 'Remarks (Problems Encountered)',
                                            style: {
                                                display: 'block',
                                                marginBottom: '6px',
                                                color: '#495057',
                                                fontSize: '13px',
                                                fontWeight: '600'
                                            }
                                        }),
                                        $({
                                            tag: 'textarea',
                                            att: {
                                                name: 'remarks',
                                                placeholder: 'Enter any problems encountered...',
                                                rows: '3'
                                            },
                                            style: {
                                                width: '100%',
                                                padding: '10px 14px',
                                                backgroundColor: '#ffffff',
                                                border: '1px solid #dee2e6',
                                                borderRadius: '8px',
                                                color: '#212529',
                                                fontSize: '14px',
                                                outline: 'none',
                                                resize: 'vertical',
                                                fontFamily: 'inherit',
                                                transition: 'all 0.2s ease'
                                            },
                                            text: currentQData.remarks || '',
                                            elementHandler: (el) => {
                                                el.addEventListener('focus', () => {
                                                    el.style.borderColor = '#0d6efd';
                                                    el.style.boxShadow = '0 0 0 3px rgba(13, 110, 253, 0.1)';
                                                });
                                                el.addEventListener('blur', () => {
                                                    el.style.borderColor = '#dee2e6';
                                                    el.style.boxShadow = 'none';
                                                });
                                            }
                                        })
                                    ]
                                }),

                                // Preventive/Corrective Measures
                                $({
                                    tag: 'div',
                                    style: { marginBottom: '20px' },
                                    child: [
                                        $({
                                            tag: 'label',
                                            text: 'Preventive/Corrective Measures',
                                            style: {
                                                display: 'block',
                                                marginBottom: '6px',
                                                color: '#495057',
                                                fontSize: '13px',
                                                fontWeight: '600'
                                            }
                                        }),
                                        $({
                                            tag: 'textarea',
                                            att: {
                                                name: 'measures',
                                                placeholder: 'Enter preventive or corrective measures...',
                                                rows: '3'
                                            },
                                            style: {
                                                width: '100%',
                                                padding: '10px 14px',
                                                backgroundColor: '#ffffff',
                                                border: '1px solid #dee2e6',
                                                borderRadius: '8px',
                                                color: '#212529',
                                                fontSize: '14px',
                                                outline: 'none',
                                                resize: 'vertical',
                                                fontFamily: 'inherit',
                                                transition: 'all 0.2s ease'
                                            },
                                            text: currentQData.measures || '',
                                            elementHandler: (el) => {
                                                el.addEventListener('focus', () => {
                                                    el.style.borderColor = '#0d6efd';
                                                    el.style.boxShadow = '0 0 0 3px rgba(13, 110, 253, 0.1)';
                                                });
                                                el.addEventListener('blur', () => {
                                                    el.style.borderColor = '#dee2e6';
                                                    el.style.boxShadow = 'none';
                                                });
                                            }
                                        })
                                    ]
                                }),

                                // Modal footer
                                $({
                                    tag: 'div',
                                    style: {
                                        display: 'flex',
                                        justifyContent: 'flex-end',
                                        gap: '12px',
                                        marginTop: '24px',
                                        borderTop: '1px solid #e9ecef',
                                        paddingTop: '20px'
                                    },
                                    child: [
                                        $({
                                            tag: 'button',
                                            att: { type: 'button' },
                                            text: 'Cancel',
                                            style: {
                                                padding: '10px 24px',
                                                backgroundColor: 'transparent',
                                                border: '1px solid #dee2e6',
                                                borderRadius: '8px',
                                                color: '#6c757d',
                                                fontSize: '14px',
                                                fontWeight: '500',
                                                cursor: 'pointer',
                                                transition: 'all 0.2s ease'
                                            },
                                            event: {
                                                type: 'click',
                                                method: closeModal
                                            },
                                            elementHandler: (el) => {
                                                el.addEventListener('mouseenter', () => {
                                                    el.style.borderColor = '#0d6efd';
                                                    el.style.color = '#0d6efd';
                                                    el.style.backgroundColor = '#f8f9fa';
                                                });
                                                el.addEventListener('mouseleave', () => {
                                                    el.style.borderColor = '#dee2e6';
                                                    el.style.color = '#6c757d';
                                                    el.style.backgroundColor = 'transparent';
                                                });
                                            }
                                        }),
                                        $({
                                            tag: 'button',
                                            att: { type: 'button' },
                                            text: submissionMode ? 'Submit to RDE Office' : 'Save Changes',
                                            style: {
                                                padding: '10px 28px',
                                                backgroundColor: '#0d6efd',
                                                border: 'none',
                                                borderRadius: '8px',
                                                color: '#ffffff',
                                                fontSize: '14px',
                                                fontWeight: '500',
                                                cursor: 'pointer',
                                                transition: 'all 0.2s ease',
                                                boxShadow: '0 2px 8px rgba(13, 110, 253, 0.3)'
                                            },
                                            event: {
                                                type: 'click',
                                                method: saveMonitoringData
                                            },
                                            elementHandler: (el) => {
                                                el.addEventListener('mouseenter', () => {
                                                    el.style.backgroundColor = '#0b5ed7';
                                                    el.style.transform = 'translateY(-2px)';
                                                    el.style.boxShadow = '0 4px 15px rgba(13, 110, 253, 0.4)';
                                                });
                                                el.addEventListener('mouseleave', () => {
                                                    el.style.backgroundColor = '#0d6efd';
                                                    el.style.transform = 'translateY(0)';
                                                    el.style.boxShadow = '0 2px 8px rgba(13, 110, 253, 0.3)';
                                                });
                                            }
                                        })
                                    ]
                                })
                            ]
                        })
                    ]
                })
            ]
        })

        document.body.appendChild(modalElement)

        // Set status select value
        setTimeout(() => {
            const statusSelect = document.querySelector('select[name="status"]')
            if (statusSelect && currentQData.status) {
                statusSelect.value = currentQData.status
            }
        }, 100)
    }

    const saveMonitoringData = async () => {
        const form = document.getElementById('monitoring-form')
        const formData = new FormData(form)
        if (submissionMode) {
            formData.set('action', 'submit')
            formData.set('research_id', formData.get('project_id'))
            formData.set('start_date', formData.get('startDate') || '')
            formData.set('fund_source', formData.get('fundSource') || '')
            formData.set('status_value', formData.get('status') || '')
        } else {
            formData.append('action', 'save')
        }

        showLoading()
        try {
            const response = await fetch('/quarterlyMonitoring', {
                method: 'POST',
                body: formData
            })

            const result = await response.json()

            if (result.success) {
                closeModal()
                showNotification(submissionMode ? 'Quarterly report submitted to the RDE Office' : 'Monitoring data saved successfully', 'success')
                await refreshData()
            } else {
                showNotification(result.message || (submissionMode ? 'Unable to submit quarterly report' : 'Error saving monitoring data'), 'error')
            }
        } catch (error) {
            console.error('Error saving monitoring data:', error)
            showNotification('Error connecting to server', 'error')
        } finally {
            hideLoading()
        }
    }

    const refreshData = async () => {
        monitoringData = []
        filteredData = []
        hasMore = true
        nextCursor = null
        const category = currentCategory === 'All Categories' ? null : currentCategory
        const center = currentCenter === 'All Centers' ? null : currentCenter
        const campus = currentCampus === 'All Campuses' ? null : currentCampus
        await fetchMonitoringData(null, 'next', null, category, currentQuarter, currentYear, center, campus)
    }

    const openSubmissionReview = async () => {
        const modal = document.createElement('div')
        Object.assign(modal.style, {
            position: 'fixed',
            inset: '0',
            zIndex: '5000',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            backgroundColor: 'rgba(0, 0, 0, 0.5)'
        })

        const dialog = document.createElement('section')
        Object.assign(dialog.style, {
            display: 'flex',
            flexDirection: 'column',
            width: 'min(1200px, 96vw)',
            height: 'min(900px, 92vh)',
            overflow: 'hidden',
            borderRadius: '16px',
            backgroundColor: '#ffffff',
            color: '#0f172a',
            fontFamily: 'Inter, Segoe UI, sans-serif'
        })

        const header = document.createElement('header')
        Object.assign(header.style, {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 20px',
            borderBottom: '1px solid #e2e8f0'
        })
        const heading = document.createElement('h2')
        heading.textContent = 'Quarterly report review'
        heading.style.margin = '0'
        const close = document.createElement('button')
        close.type = 'button'
        close.textContent = 'Close'
        Object.assign(close.style, {
            padding: '8px 14px',
            border: '1px solid #cbd5e1',
            borderRadius: '8px',
            backgroundColor: '#ffffff',
            cursor: 'pointer'
        })
        close.addEventListener('click', () => modal.remove())
        header.append(heading, close)

        const message = document.createElement('p')
        message.setAttribute('role', 'status')
        message.style.padding = '0 20px'
        const submissions = document.createElement('div')
        Object.assign(submissions.style, {
            display: 'grid',
            alignContent: 'start',
            gap: '12px',
            padding: '0 20px 20px',
            overflowY: 'auto'
        })
        dialog.append(header, message, submissions)
        modal.append(dialog)
        document.body.append(modal)

        const makeButton = (text, primary = false) => {
            const button = document.createElement('button')
            button.type = 'button'
            button.textContent = text
            Object.assign(button.style, {
                padding: '8px 14px',
                border: `1px solid ${primary ? '#1d4ed8' : '#cbd5e1'}`,
                borderRadius: '8px',
                backgroundColor: primary ? '#1d4ed8' : '#ffffff',
                color: primary ? '#ffffff' : '#1e293b',
                cursor: 'pointer'
            })
            return button
        }

        const review = async (control, id, decision, reason = '') => {
            control.disabled = true
            const formData = new FormData()
            formData.set('action', 'review_submission')
            formData.set('id', id)
            formData.set('decision', decision)
            formData.set('reason', reason)
            try {
                const response = await fetch('/quarterlyMonitoring', { method: 'POST', body: formData })
                const result = await response.json()
                if (!response.ok || !result.success) {
                    throw new Error(result.message || 'The review decision could not be saved.')
                }
                await refreshData()
                await loadSubmissions(result.message || 'Decision saved.')
            } catch (error) {
                console.error('Error reviewing quarterly report:', error)
                message.textContent = error.message || 'The review decision could not be saved.'
                control.disabled = false
            }
        }

        const createSubmissionCard = (submission) => {
            const card = document.createElement('article')
            Object.assign(card.style, {
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                padding: '16px',
                backgroundColor: '#f8fafc'
            })
            const title = document.createElement('h3')
            title.textContent = submission.title || 'Untitled project'
            Object.assign(title.style, { margin: '0 0 8px', fontSize: '1rem' })
            const role = submission.submitter_role === 'research_chair' ? 'Research Chair' : 'Faculty'
            const summary = document.createElement('p')
            summary.textContent = `${submission.submitter_name} (${role}) · ${submission.quarter} ${submission.year} · ${submission.submission_status}`
            summary.style.color = '#475569'
            const fields = document.createElement('dl')
            Object.assign(fields.style, {
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: '8px 16px',
                margin: '12px 0'
            })
            const values = [
                ['Start date', submission.start_date || '—'],
                ['Location', submission.location || '—'],
                ['Fund source', submission.fund_source || '—'],
                ['Completion', submission.completion == null ? '—' : `${submission.completion}%`],
                ['Status', submission.status_value || '—'],
                ['Remarks', submission.remarks || '—'],
                ['Measures', submission.measures || '—']
            ]
            values.forEach(([label, value]) => {
                const term = document.createElement('dt')
                term.textContent = label
                term.style.fontWeight = '700'
                const description = document.createElement('dd')
                description.textContent = value
                Object.assign(description.style, { margin: '0', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' })
                fields.append(term, description)
            })
            card.append(title, summary, fields)

            if (submission.submission_status === 'pending') {
                const actions = document.createElement('div')
                Object.assign(actions.style, { display: 'flex', gap: '8px', flexWrap: 'wrap' })
                const accept = makeButton('Accept', true)
                accept.addEventListener('click', () => review(accept, submission.id, 'accepted'))
                const reject = makeButton('Reject')
                const rejectionForm = document.createElement('form')
                Object.assign(rejectionForm.style, { display: 'grid', gap: '8px', marginTop: '12px' })
                rejectionForm.hidden = true
                const reason = document.createElement('textarea')
                reason.name = 'reason'
                reason.required = true
                reason.maxLength = 2000
                reason.rows = 3
                reason.placeholder = 'Enter a reason for rejection'
                Object.assign(reason.style, {
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: '8px',
                    border: '1px solid #cbd5e1',
                    borderRadius: '8px'
                })
                const confirm = makeButton('Confirm rejection', true)
                confirm.type = 'submit'
                reject.addEventListener('click', () => {
                    rejectionForm.hidden = !rejectionForm.hidden
                    if (!rejectionForm.hidden) reason.focus()
                })
                rejectionForm.addEventListener('submit', (event) => {
                    event.preventDefault()
                    if (reason.value.trim()) review(confirm, submission.id, 'rejected', reason.value.trim())
                })
                actions.append(accept, reject)
                rejectionForm.append(reason, confirm)
                card.append(actions, rejectionForm)
            } else if (submission.rejection_reason) {
                const reason = document.createElement('p')
                reason.textContent = `Rejection reason: ${submission.rejection_reason}`
                reason.style.color = '#991b1b'
                card.append(reason)
            }
            return card
        }

        async function loadSubmissions(statusMessage = '') {
            message.textContent = statusMessage || 'Loading submitted reports…'
            try {
                const formData = new FormData()
                formData.set('action', 'list_submissions')
                const response = await fetch('/quarterlyMonitoring', { method: 'POST', body: formData })
                const result = await response.json()
                if (!response.ok || !result.success) {
                    throw new Error(result.message || 'Unable to load quarterly reports.')
                }
                submissions.replaceChildren(...result.submissions.map(createSubmissionCard))
                message.textContent = statusMessage || (result.submissions.length
                    ? 'Accept a report to add its data to the monitoring table, or reject it with a reason.'
                    : 'No quarterly reports have been submitted yet.')
            } catch (error) {
                console.error('Error loading quarterly reports:', error)
                message.textContent = error.message || 'Unable to load quarterly reports.'
            }
        }

        loadSubmissions()
    }

    const updateFilterButtons = (activeFilter) => {
        const filterButtons = document.querySelectorAll('.filter-btn')

        filterButtons.forEach(button => {
            const buttonText = button.textContent.trim()

            if (buttonText === activeFilter) {
                button.style.backgroundColor = 'deepskyblue'
                button.style.color = '#fff'
                button.style.opacity = '1'
            } else {
                button.style.backgroundColor = 'transparent'
                button.style.color = '#aaa'
                button.style.opacity = '0.8'
            }
        })
    }

    const updateQuarterButtons = (activeQuarter) => {
        const quarterButtons = document.querySelectorAll('.quarter-btn')
        quarterButtons.forEach(button => {
            const buttonText = button.textContent.trim()
            if (buttonText === activeQuarter) {
                button.style.backgroundColor = 'deepskyblue'
                button.style.color = '#fff'
                button.style.opacity = '1'
            } else {
                button.style.backgroundColor = 'transparent'
                button.style.color = '#aaa'
                button.style.opacity = '0.8'
            }
        })
    }
    
    const FilterBar = () => {
        return $({
            tag: 'div',
            att: { className: 'filter-bar' },
            style: {
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '16px 24px',
                backgroundColor: '#ffffff',
                borderBottom: '1px solid #e9ecef',
                flexWrap: 'wrap',
                gap: '15px'
            },
            child: [
                $({
                    tag: 'div',
                    style: {
                        display: 'flex',
                        alignItems: 'center',
                        gap: '20px',
                        flexWrap: 'wrap'
                    },
                    child: [
                        $({
                            tag: 'div',
                            style: {
                                display: 'flex',
                                alignItems: 'center',
                                gap: '12px'
                            },
                            child: [
                                $({
                                    tag: 'span',
                                    att: { className: 'fa-solid fa-chart-line' },
                                    style: { color: '#0d6efd', fontSize: '22px' }
                                }),
                                $({
                                    tag: 'h2',
                                    text: 'Quarterly Monitoring',
                                    style: {
                                        color: '#212529',
                                        fontFamily: 'Segoe UI, sans-serif',
                                        fontSize: '22px',
                                        fontWeight: '600',
                                        margin: '0',
                                        letterSpacing: '-0.5px'
                                    }
                                }),
                                $({
                                    tag: 'span',
                                    att: { className: 'record-count' },
                                    style: {
                                        backgroundColor: '#f1f3f5',
                                        color: '#6c757d',
                                        padding: '4px 10px',
                                        borderRadius: '20px',
                                        fontSize: '12px',
                                        fontFamily: 'monospace',
                                        border: '1px solid #dee2e6'
                                    },
                                    text: '0 of 0 records'
                                })
                            ]
                        }),
                        // Quarter and Year selects
                        $({
                            tag: 'div',
                            style: {
                                display: 'flex',
                                gap: '12px',
                                backgroundColor: '#f8f9fa',
                                padding: '4px 12px',
                                borderRadius: '12px',
                                border: '1px solid #dee2e6'
                            },
                            child: [
                                $({
                                    tag: 'select',
                                    att: { className: 'year-select' },
                                    style: {
                                        backgroundColor: 'transparent',
                                        border: 'none',
                                        borderRadius: '8px',
                                        padding: '8px 12px',
                                        color: '#212529',
                                        fontSize: '13px',
                                        cursor: 'pointer',
                                        outline: 'none'
                                    },
                                    child: years.map(y =>
                                        $({
                                            tag: 'option',
                                            att: { value: y },
                                            text: y,
                                            selected: y === currentYear
                                        })
                                    ),
                                    event: {
                                        type: 'change',
                                        method: async (e) => {
                                            currentYear = e.target.value
                                            await refreshData()
                                        }
                                    }
                                }),
                                $({
                                    tag: 'select',
                                    att: { className: 'center-select' },
                                    style: {
                                        backgroundColor: 'transparent',
                                        border: 'none',
                                        borderRadius: '8px',
                                        padding: '8px 12px',
                                        color: '#212529',
                                        fontSize: '13px',
                                        cursor: 'pointer',
                                        outline: 'none',
                                        maxWidth: '200px'
                                    },
                                    child: centers.map(c =>
                                        $({
                                            tag: 'option',
                                            att: { value: c },
                                            text: c,
                                            selected: c === currentCenter
                                        })
                                    ),
                                    event: {
                                        type: 'change',
                                        method: async (e) => {
                                            const selectedCenter = e.target.value
                                            currentCenter = selectedCenter

                                            const centerToCategory = {
                                                "Crop Science Research & Developement Center (CSRDC)": "Natural / Biological",
                                                "Livestock Research & Development Center (LRDC)": "Natural / Biological",
                                                "Fisheries Research & Development Center (FRDC)": "Natural / Biological",
                                                "Food and Industrial Technology Research & Development Center (FITRDC)": "Food",
                                                "Social Science Research & Development Center (SSRDC)": "Social Science",
                                                "Machinery and Agricultural Technology Engineering Center (MATEC)": "Industrial",
                                                "Coconut Research and Development Center (Coco RDC)": "Natural / Biological",
                                                "Extension (Extension)": "Extension"
                                            }

                                            if (selectedCenter === 'All Centers') {
                                                currentCategory = 'All Categories'
                                            } else if (centerToCategory[selectedCenter]) {
                                                currentCategory = centerToCategory[selectedCenter]
                                            } else {
                                                currentCategory = 'All Categories'
                                            }

                                            await refreshData()
                                            updateFilterButtons(currentCategory)
                                        }
                                    }
                                }),
                                $({
                                    tag: 'select',
                                    att: { className: 'campus-select' },
                                    style: {
                                        backgroundColor: 'transparent',
                                        border: 'none',
                                        borderRadius: '8px',
                                        padding: '8px 12px',
                                        color: '#212529',
                                        fontSize: '13px',
                                        cursor: 'pointer',
                                        outline: 'none',
                                        maxWidth: '150px'
                                    },
                                    child: campuses.map(c =>
                                        $({
                                            tag: 'option',
                                            att: { value: c },
                                            text: c,
                                            selected: c === currentCampus
                                        })
                                    ),
                                    event: {
                                        type: 'change',
                                        method: async (e) => {
                                            currentCampus = e.target.value
                                            await refreshData()
                                        }
                                    }
                                })
                            ]
                        }),
                        // Category filter buttons
                        $({
                            tag: 'div',
                            style: {
                                display: 'flex',
                                gap: '8px',
                                backgroundColor: '#f1f3f5',
                                padding: '4px',
                                borderRadius: '12px',
                                border: '1px solid #dee2e6'
                            },
                            child: categories.map(cat =>
                                $({
                                    tag: 'button',
                                    att: { className: 'filter-btn', 'data-filter': cat },
                                    text: cat,
                                    style: {
                                        backgroundColor: cat === currentCategory ? '#0d6efd' : 'transparent',
                                        border: 'none',
                                        borderRadius: '8px',
                                        padding: '8px 16px',
                                        color: cat === currentCategory ? '#ffffff' : '#495057',
                                        fontSize: '12px',
                                        fontWeight: '500',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s ease',
                                        opacity: cat === currentCategory ? '1' : '0.8',
                                        whiteSpace: 'nowrap'
                                    },
                                    event: {
                                        type: 'click',
                                        method: async () => {
                                            currentCategory = cat
                                            await refreshData()
                                            updateFilterButtons(cat)
                                        }
                                    },
                                    event2: {
                                        type: 'mouseenter',
                                        method: (e) => {
                                            if (cat !== currentCategory) {
                                                e.target.style.backgroundColor = '#e9ecef'
                                                e.target.style.color = '#212529'
                                            }
                                        }
                                    },
                                    event3: {
                                        type: 'mouseleave',
                                        method: (e) => {
                                            if (cat !== currentCategory) {
                                                e.target.style.backgroundColor = 'transparent'
                                                e.target.style.color = '#495057'
                                            }
                                        }
                                    }
                                })
                            )
                        })
                    ]
                }),
                // Search input only
                $({
                    tag: 'div',
                    style: {
                        position: 'relative',
                        display: 'flex',
                        alignItems: 'center'
                    },
                    child: [
                        $({
                            tag: 'span',
                            att: { className: 'fa-solid fa-magnifying-glass' },
                            style: {
                                position: 'absolute',
                                left: '14px',
                                color: '#6c757d',
                                fontSize: '14px',
                                zIndex: '1'
                            }
                        }),
                        $({
                            tag: 'input',
                            att: {
                                type: 'text',
                                placeholder: 'Search by title or researcher...',
                                className: 'monitoring-search-input'
                            },
                            style: {
                                backgroundColor: '#ffffff',
                                border: '1px solid #dee2e6',
                                borderRadius: '30px',
                                padding: '10px 16px 10px 42px',
                                color: '#212529',
                                fontSize: '14px',
                                width: '260px',
                                outline: 'none',
                                transition: 'all 0.3s ease'
                            },
                            event: {
                                type: 'focus',
                                method: (e) => {
                                    e.target.style.borderColor = '#0d6efd'
                                    e.target.style.boxShadow = '0 0 0 3px rgba(13, 110, 253, 0.1)'
                                }
                            },
                            event2: {
                                type: 'blur',
                                method: (e) => {
                                    e.target.style.borderColor = '#dee2e6'
                                    e.target.style.boxShadow = 'none'
                                }
                            },
                            event3: {
                                type: 'input',
                                method: debounce(async (e) => {
                                    const term = e.target.value.trim()

                                    if (term === '') {
                                        searchMode = false
                                        searchTerm = ''
                                        searchCursor = null
                                        searchHasMore = true
                                        await refreshData()
                                    } else {
                                        searchMode = true
                                        searchTerm = term
                                        searchCursor = null
                                        searchHasMore = true

                                        monitoringData = []
                                        filteredData = []
                                        updateTableWithData()

                                        await fetchMonitoringData(null, 'next', term, null, null, null)
                                    }
                                }, 300)
                            }
                        })
                    ]
                }),
                // Quarter Filter Buttons
                $({
                    tag: 'div',
                    style: {
                        display: 'flex',
                        gap: '8px',
                        backgroundColor: '#f1f3f5',
                        padding: '4px',
                        borderRadius: '12px',
                        border: '1px solid #dee2e6'
                    },
                    child: quarters.map(q =>
                        $({
                            tag: 'button',
                            att: { className: 'quarter-btn' },
                            text: q.value,
                            style: {
                                backgroundColor: q.value === currentQuarter ? '#0d6efd' : 'transparent',
                                border: 'none',
                                borderRadius: '8px',
                                padding: '8px 16px',
                                color: q.value === currentQuarter ? '#ffffff' : '#495057',
                                fontSize: '12px',
                                fontWeight: '500',
                                cursor: 'pointer',
                                transition: 'all 0.2s ease',
                                opacity: q.value === currentQuarter ? '1' : '0.8',
                                whiteSpace: 'nowrap'
                            },
                            event: {
                                type: 'click',
                                method: async () => {
                                    currentQuarter = q.value
                                    await refreshData()
                                    updateQuarterButtons(q.value)
                                }
                            },
                            event2: {
                                type: 'mouseenter',
                                method: (e) => {
                                    if (q.value !== currentQuarter) {
                                        e.target.style.backgroundColor = '#e9ecef'
                                        e.target.style.color = '#212529'
                                    }
                                }
                            },
                            event3: {
                                type: 'mouseleave',
                                method: (e) => {
                                    if (q.value !== currentQuarter) {
                                        e.target.style.backgroundColor = 'transparent'
                                        e.target.style.color = '#495057'
                                    }
                                }
                            }
                        })
                    )
                }),
                ...(!submissionMode ? [$({
                    tag: 'button',
                    text: 'Review Submissions',
                    att: { type: 'button' },
                    style: {
                        padding: '10px 16px',
                        border: '1px solid #0d6efd',
                        borderRadius: '10px',
                        backgroundColor: '#0d6efd',
                        color: '#ffffff',
                        fontSize: '13px',
                        fontWeight: '600',
                        cursor: 'pointer',
                        whiteSpace: 'nowrap'
                    },
                    event: {
                        type: 'click',
                        method: openSubmissionReview
                    }
                })] : [])
            ]
        })
    }

    const StatsCards = () => {
        const hexToRgb = (hex) => {
            const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
            return result ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}` : '255, 255, 255';
        };

        const openComponentModal = (title, ComponentFn) => {
            const modal = $({
                tag: 'div',
                style: {
                    position: 'fixed',
                    top: '0',
                    left: '0',
                    width: '100%',
                    height: '100%',
                    backgroundColor: 'rgba(0, 0, 0, 0.5)',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    zIndex: '5000',
                    fontFamily: 'Segoe UI, sans-serif',
                    backdropFilter: 'blur(4px)'
                },
                child: [
                    $({
                        tag: 'div',
                        style: {
                            backgroundColor: '#ffffff',
                            borderRadius: '16px',
                            width: '95vw',
                            height: '92vh',
                            display: 'flex',
                            flexDirection: 'column',
                            overflow: 'hidden',
                            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                            border: '1px solid #e9ecef'
                        },
                        child: [
                            // Header
                            $({
                                tag: 'div',
                                style: {
                                    padding: '18px 28px',
                                    borderBottom: '1px solid #e9ecef',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    backgroundColor: '#ffffff'
                                },
                                child: [
                                    $({
                                        tag: 'h2',
                                        text: title,
                                        style: {
                                            margin: '0',
                                            fontSize: '22px',
                                            fontWeight: '600',
                                            color: '#212529',
                                            letterSpacing: '-0.5px'
                                        }
                                    }),
                                    $({
                                        tag: 'button',
                                        style: {
                                            backgroundColor: 'transparent',
                                            border: 'none',
                                            color: '#6c757d',
                                            width: '36px',
                                            height: '36px',
                                            borderRadius: '50%',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            cursor: 'pointer',
                                            transition: 'all 0.2s'
                                        },
                                        child: [$({ tag: 'i', att: { className: 'fa-solid fa-xmark' }, style: { fontSize: '20px' } })],
                                        event: {
                                            type: 'click',
                                            method: () => modal.remove()
                                        }
                                    })
                                ]
                            }),
                            // Content
                            $({
                                tag: 'div',
                                style: {
                                    flex: '1',
                                    overflow: 'hidden',
                                    backgroundColor: '#f8f9fa'
                                },
                                child: [ComponentFn()]
                            })
                        ]
                    })
                ]
            })

            document.body.appendChild(modal)
        }

        // Helper function to create a stat card with CSS hover effects
        const createStatCard = (iconClass, iconColor, label, onClick = null, value = '0', id = null) => {
            const rgbValues = hexToRgb(iconColor);

            const card = $({
                tag: 'div',
                att: { 
                    className: 'stat-card',
                    'data-icon-color': iconColor,
                    'data-rgb': rgbValues
                },
                style: {
                    backgroundColor: '#ffffff',
                    borderRadius: '12px',
                    padding: '18px 22px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '16px',
                    border: '1px solid #e9ecef',
                    cursor: onClick ? 'pointer' : 'default',
                    transition: 'all 0.3s ease',
                    position: 'relative',
                    overflow: 'hidden',
                    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)'
                },
                child: [
                    // Background glow effect
                    $({
                        tag: 'div',
                        att: { className: 'card-glow' },
                        style: {
                            position: 'absolute',
                            top: '0',
                            left: '0',
                            width: '100%',
                            height: '100%',
                            background: `radial-gradient(circle at 70% 30%, rgba(${rgbValues}, 0.06) 0%, transparent 70%)`,
                            opacity: '0',
                            transition: 'opacity 0.3s ease',
                            pointerEvents: 'none'
                        }
                    }),
                    // Icon container
                    $({
                        tag: 'div',
                        att: { className: 'stat-icon-container' },
                        style: {
                            width: '54px',
                            height: '54px',
                            borderRadius: '12px',
                            backgroundColor: `rgba(${rgbValues}, 0.10)`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            border: `1px solid rgba(${rgbValues}, 0.15)`,
                            transition: 'all 0.3s ease',
                            flexShrink: '0'
                        },
                        child: [
                            $({
                                tag: 'span',
                                att: { className: iconClass },
                                style: {
                                    color: iconColor,
                                    fontSize: '26px',
                                    transition: 'all 0.3s ease'
                                }
                            })
                        ]
                    }),
                    // Text content
                    $({
                        tag: 'div',
                        style: {
                            display: 'flex',
                            flexDirection: 'column',
                            flex: '1',
                            minWidth: '0'
                        },
                        child: [
                            $({
                                tag: 'span',
                                att: { className: 'stat-value', id: id },
                                text: value,
                                style: {
                                    fontSize: '32px',
                                    fontWeight: '700',
                                    color: '#212529',
                                    lineHeight: '1.2',
                                    transition: 'color 0.3s ease'
                                }
                            }),
                            $({
                                tag: 'span',
                                att: { className: 'stat-label' },
                                text: label,
                                style: {
                                    fontSize: '13px',
                                    color: '#6c757d',
                                    fontWeight: '500',
                                    transition: 'color 0.3s ease',
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis'
                                }
                            })
                        ]
                    })
                ]
            });

            if (onClick) {
                card.addEventListener('click', onClick);
            }

            return card;
        };

        return $({
            tag: 'div',
            att: { className: 'stats-cards' },
            style: {
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: '16px',
                padding: '20px 24px',
                backgroundColor: '#ffffff',
                borderBottom: '1px solid #e9ecef'
            },
            child: [
                // Total On-Going Projects
                $({
                    tag: 'div',
                    att: { className: 'stat-card stat-card-ongoing' },
                    style: {
                        backgroundColor: '#ffffff',
                        borderRadius: '12px',
                        padding: '18px 22px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '16px',
                        border: '1px solid #e9ecef',
                        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
                        transition: 'all 0.3s ease',
                        cursor: 'default',
                        position: 'relative',
                        overflow: 'hidden'
                    },
                    child: [
                        // Glow effect
                        $({
                            tag: 'div',
                            style: {
                                position: 'absolute',
                                top: '0',
                                left: '0',
                                width: '100%',
                                height: '100%',
                                background: 'radial-gradient(circle at 70% 30%, rgba(13, 110, 253, 0.06) 0%, transparent 70%)',
                                opacity: '0',
                                transition: 'opacity 0.3s ease',
                                pointerEvents: 'none'
                            }
                        }),
                        $({
                            tag: 'div',
                            style: {
                                width: '54px',
                                height: '54px',
                                borderRadius: '12px',
                                backgroundColor: 'rgba(13, 110, 253, 0.10)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                border: '1px solid rgba(13, 110, 253, 0.15)',
                                transition: 'all 0.3s ease',
                                flexShrink: '0'
                            },
                            child: [
                                $({
                                    tag: 'span',
                                    att: { className: 'fa-solid fa-diagram-project' },
                                    style: { color: '#0d6efd', fontSize: '26px', transition: 'all 0.3s ease' }
                                })
                            ]
                        }),
                        $({
                            tag: 'div',
                            style: { display: 'flex', flexDirection: 'column' },
                            child: [
                                $({
                                    tag: 'span',
                                    att: { className: 'stat-value', id: 'ongoing-stat-value' },
                                    text: '0',
                                    style: {
                                        fontSize: '32px',
                                        fontWeight: '700',
                                        color: '#212529',
                                        lineHeight: '1.2',
                                        transition: 'color 0.3s ease'
                                    }
                                }),
                                $({
                                    tag: 'span',
                                    text: 'On-Going',
                                    style: {
                                        fontSize: '13px',
                                        color: '#6c757d',
                                        fontWeight: '500',
                                        transition: 'color 0.3s ease'
                                    }
                                })
                            ]
                        })
                    ]
                }),
                // Completed Research
                $({
                    tag: 'div',
                    att: { className: 'stat-card stat-card-completed' },
                    style: {
                        backgroundColor: '#ffffff',
                        borderRadius: '12px',
                        padding: '18px 22px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '16px',
                        border: '1px solid #e9ecef',
                        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
                        transition: 'all 0.3s ease',
                        cursor: 'default',
                        position: 'relative',
                        overflow: 'hidden'
                    },
                    child: [
                        // Glow effect
                        $({
                            tag: 'div',
                            style: {
                                position: 'absolute',
                                top: '0',
                                left: '0',
                                width: '100%',
                                height: '100%',
                                background: 'radial-gradient(circle at 70% 30%, rgba(40, 167, 69, 0.06) 0%, transparent 70%)',
                                opacity: '0',
                                transition: 'opacity 0.3s ease',
                                pointerEvents: 'none'
                            }
                        }),
                        $({
                            tag: 'div',
                            style: {
                                width: '54px',
                                height: '54px',
                                borderRadius: '12px',
                                backgroundColor: 'rgba(40, 167, 69, 0.10)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                border: '1px solid rgba(40, 167, 69, 0.15)',
                                transition: 'all 0.3s ease',
                                flexShrink: '0'
                            },
                            child: [
                                $({
                                    tag: 'span',
                                    att: { className: 'fa-solid fa-check-circle' },
                                    style: { color: '#28a745', fontSize: '26px', transition: 'all 0.3s ease' }
                                })
                            ]
                        }),
                        $({
                            tag: 'div',
                            style: { display: 'flex', flexDirection: 'column' },
                            child: [
                                $({
                                    tag: 'span',
                                    att: { className: 'stat-value', id: 'completed-stat-value' },
                                    text: '0',
                                    style: {
                                        fontSize: '32px',
                                        fontWeight: '700',
                                        color: '#212529',
                                        lineHeight: '1.2',
                                        transition: 'color 0.3s ease'
                                    }
                                }),
                                $({
                                    tag: 'span',
                                    text: 'Completed',
                                    style: {
                                        fontSize: '13px',
                                        color: '#6c757d',
                                        fontWeight: '500',
                                        transition: 'color 0.3s ease'
                                    }
                                })
                            ]
                        })
                    ]
                }),
                // Publications
                createStatCard('fa-solid fa-book-open', '#fd7e14', 'Publications', () => openComponentModal('Publications', Publication), currentStats.publications || 0),
                // Presentations
                createStatCard('fa-solid fa-chalkboard-user', '#dc3545', 'Presentations', () => openComponentModal('Presentations', PresentationResearch), currentStats.presentations || 0),
                // IP Assets
                createStatCard('fa-solid fa-trophy', '#6f42c1', 'IP Assets', () => openComponentModal('IP Assets', PatentUM), currentStats.assets || 0),
                // Collaborations
                createStatCard('fa-solid fa-handshake', '#20c997', 'Collaborations', null, currentStats.collaborations || 0),
                // Research Activity Conducted
                createStatCard('fa-solid fa-flask', '#4e5b9c', 'Research Activity Conducted', null, currentStats.activityConducted || 0)
            ]
        })
    }
  
    const DataTable = () => {
        const colgroup = $({ tag: 'colgroup' })

        const fixedWidths = ['50px', '280px', '160px', '90px', '110px', '120px']
        fixedWidths.forEach(w => {
            colgroup.appendChild($({ tag: 'col', style: { width: w } }))
        })

        const subWidths = ['100px', '160px', '220px', '220px']
        subWidths.forEach(w => {
            colgroup.appendChild($({ tag: 'col', style: { width: w } }))
        })
        
        return $({
            tag: 'div',
            style: {
                width: '100%',
                height: 'calc(100% - 280px)',
                overflowX: 'auto',
                overflowY: 'auto',
                backgroundColor: '#ffffff',  // Change this line from '#2a2a2a' to '#ffffff'
                position: 'relative'
            },
            elementHandler: (el) => {
                scrollContainer = el
                scrollContainer.addEventListener('scroll', handleScroll)
                fetchMonitoringData()
            },
            child: [
                $({
                    tag: 'table',
                    style: {
                        width: 'max-content',
                        minWidth: '100%',
                        tableLayout: 'fixed',
                        borderCollapse: 'collapse'
                    },
                    child: [
                        colgroup,
                        TableHeader(),
                        $({
                            tag: 'tbody',
                            elementHandler: (el) => {
                                tableBody = el
                            }
                        })
                    ]
                })
            ]
        })
    }

    const TableHeader = () => {
        const row1 = $({ tag: 'tr' })

        const fixedHeaders = [
            'NO.',
            'PROGRAM/PROJECT/STUDY TITLE',
            'RESEARCHER/S',
            'START DATE',
            'FUND SOURCE',
            'LOCATION',
            '% of Completion',
            'Status',
            'Remarks',
            'Measures',
            'Actions',
            submissionMode ? 'Submission Status' : 'Mark As'
        ]

        fixedHeaders.forEach(header => {
            const isCenter = ['NO.', '% of Completion', 'Status'].includes(header)

            const th = $({
                tag: 'th',
                text: header,
                style: {
                    padding: '12px 8px',
                    textAlign: isCenter ? 'center' : 'left',
                    fontSize: '11px',
                    fontWeight: '600',
                    color: '#495057',
                    backgroundColor: '#f8f9fa',
                    borderBottom: '2px solid #dee2e6',
                    whiteSpace: 'normal',
                    wordBreak: 'break-word',
                    verticalAlign: 'middle',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    position: 'sticky',
                    top: '0',
                    zIndex: '10'
                }
            })
            row1.appendChild(th)
        })

        return $({
            tag: 'thead',
            child: [row1]
        })
    }

    const showNotification = (message, type = 'info') => {
        const notification = $({
            tag: 'div',
            text: message,
            style: {
                position: 'fixed',
                bottom: '20px',
                right: '20px',
                padding: '12px 24px',
                borderRadius: '8px',
                backgroundColor: type === 'error' ? '#e91e63' : '#4caf50',
                color: '#fff',
                fontSize: '14px',
                zIndex: '1001',
                boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
                animation: 'slideIn 0.3s ease'
            }
        })

        document.body.appendChild(notification)

        setTimeout(() => {
            notification.style.opacity = '0'
            notification.style.transition = 'opacity 0.3s'
            setTimeout(() => notification.remove(), 300)
        }, 3000)
    }

    function debounce(func, wait) {
        let timeout
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout)
                func(...args)
            }
            clearTimeout(timeout)
            timeout = setTimeout(later, wait)
        }
    }

    return $({
        tag: 'div',
        att: { className: 'monitoring-container' },
        externalStyle: '/client/component/rdeStaff/style/monitoring.css',
        style: {
            width: '100%',
            height: '100%',
            backgroundColor: '#ffffff',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            fontFamily: 'Segoe UI, sans-serif'
        },
        elementHandler: (el) => {
            mainContainer = el
        },
        child: [
            StatsCards(),
            FilterBar(),
            DataTable()
        ]
    })
}

export default QuarterlyMonitoringComponent