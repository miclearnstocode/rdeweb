import { AccomplishmentSubmissionPage } from './rdeStaff/script/summaryAccomplishment.js';
import { $, UnderConstruction } from '../lib/lib.js';
import { NavBar } from "./researcherComponent/script/navigation.js";
import { Frame } from "./researcherComponent/script/userFrame.js";
import { Button } from "./researcherComponent/script/navigation.js";
import { Research } from "./researcherComponent/script/research.js";
import { Error } from "../error.js";
import { Header } from "./otherComponent/header.js";
import { Settings } from "./researcherComponent/script/settings.js";
import { Create } from "./researcherComponent/script/create.js";
import { Files } from "./researcherComponent/script/Files.js";
import { ReqButton } from "./researcherComponent/script/Request.js";
import { Publication } from "./researcherComponent/script/publicationUser.js";
import { PatentUM } from "./researcherComponent/script/patentUMuser.js";
import { Utilization } from './researcherComponent/script/utilizationUser.js';
import { QuarterlyMonitoringComponent } from './rdeStaff/script/quarterlyMonitoring.js';

// Map of tab IDs to their components and configurations
const tabs = {
    'research-tab': {
        url: '/user/research/submittedDocs/submittedFiles',
        urlPattern: '/user/research/',
        label: 'Event/Activity Documents',
        icon: 'fa fa-calendar',
        page: Research,
        disabled: false,
        index: 0
    },

    'proposal-tab': {
        url: '/user/create/share',
        urlPattern: '/user/create/',
        label: 'Activity Proposal',
        icon: 'fa fa-file-text',
        page: Create,
        disabled: false,
        index: 1
    },

    'communication-tab': {
        url: '/user/systemFiles',
        urlPattern: '/user/systemFiles',
        label: 'Communication',
        icon: 'fa fa-paper-plane-o',
        page: Files,
        disabled: false,
        index: 2
    },
    /*'publication-tab': {
        url: '/user/publication',
        urlPattern: '/user/publication',
        label: 'Publication',
        icon: 'fa fa-book',
        page: Publication,
        disabled: false,
        index: 3
    },
    'patent-tab': {
        url: '/user/patent',
        urlPattern: '/user/patent',
        label: 'Patent',
        icon: 'fa fa-trademark',
        page: PatentUM,
        disabled: false,
        index: 4
    },
    'utilization-tab': {
        url: '/user/utilization',
        urlPattern: '/user/utilization',
        label: 'Utilization',
        icon: 'fa fa-handshake-o',
        page: Utilization,
        disabled: false,
        index: 5
    },*/
    'accomplishment-tab': {
        url: '/user/accomplishmentReport',
        urlPattern: '/user/accomplishmentReport',
        label: 'Accomplishment Reports',
        icon: 'fa fa-chart-bar',
        page: AccomplishmentSubmissionPage,
        disabled: false,
        index: 3
    },
    'quarterly-monitoring-tab': {
        url: '/user/quarterlyMonitoring',
        urlPattern: '/user/quarterlyMonitoring',
        label: 'Quarterly Monitoring',
        icon: 'fa fa-line-chart',
        page: () => QuarterlyMonitoringComponent({ submissionMode: true }),
        disabled: false,
        index: 4
    },
    'settings-tab': {
        url: '/user/settings/userInfo',
        urlPattern: '/user/settings/',
        label: 'Settings',
        icon: 'fa fa-sliders',
        page: Settings,
        disabled: false,
        index: 6
    }
}

// Order of tabs for display (using IDs)
const tabOrder = ['research-tab', 'proposal-tab', 'communication-tab',/* 'publication-tab', 'patent-tab', 'utilization-tab',*/ 'accomplishment-tab', 'quarterly-monitoring-tab', 'settings-tab'];

//Logo of CAPSU
export const UserPanel = () => {

    const currentPath = window.location.pathname;

    let needsRedirect = false;
    let redirectUrl = '/user/research/submittedDocs/submittedFiles'; // Default to research tab

    Object.entries(tabs).forEach(([tabId, tab]) => {
        if (currentPath.startsWith(tab.urlPattern) && tab.disabled) {
            console.warn(`⚠ Visiting disabled tab URL: ${tabId} (${tab.label}). Redirecting to research tab.`);
            needsRedirect = true;
        }
    });

    if (currentPath === '/user' || currentPath === '/user/') {
        needsRedirect = true;
    }

    if (needsRedirect) {
        window.location.replace(redirectUrl);
        return null;
    }

    let activeTabId = 'research-tab';

    Object.entries(tabs).forEach(([tabId, tab]) => {
        if (!tab.disabled && currentPath.startsWith(tab.urlPattern)) {
            activeTabId = tabId;
        }
    });

    if (tabs[activeTabId]?.disabled) {
        activeTabId = 'research-tab';
    }

    const Props = {
        getNav: (nav) => {
            nav.appendChild($({
                tag: 'div',
                att: {
                    className: 'modern-logo'
                },
                child: [
                    $({
                        tag: 'div',
                        att: {
                            className: 'logo-container'
                        },
                        child: [
                            $({
                                tag: 'img',
                                att: {
                                    src: '/client/images/cap.png',
                                    alt: 'CAPSU Logo',
                                    className: 'capsu-logo'
                                },
                                style: {
                                    width: '150px',
                                    height: '150px',
                                    objectFit: 'contain'
                                }
                            })
                        ]
                    })
                ]
            }))

            nav.appendChild(ReqButton());

            // Render tabs in the specified order
            tabOrder.forEach((tabId) => {
                const tab = tabs[tabId];
                if (!tab) return;

                // Create the button
                const button = Button({
                    icon: {
                        type: 'icon',
                        text: tab.icon,
                        class: 'tabsIcon'
                    },
                    label: {
                        type: 'label',
                        text: tab.label,
                        class: 'tabsButton'
                    },
                    eventHandler: () => {
                        if (tab.disabled) {
                            document.body.appendChild(UnderConstruction({
                                message: `${tab.label} feature is currently under construction`,
                            }));
                        } else {
                            window.location.assign(tab.url);
                        }
                    }
                });

                // Remove any existing classes
                button.className = button.className
                    .replace(/active-nav/g, '')
                    .replace(/userAnimate/g, '')
                    .replace(/disabled-tab/g, '')
                    .trim();

                // disabled class if tab is disabled
                if (tab.disabled) {
                    button.classList.add('disabled-tab');
                }

                // active class ONLY if this is the active tab AND it's not disabled
                if (tabId === activeTabId && !tab.disabled) {
                    button.classList.add('active-nav');
                }

                const buttonWrapper = $({
                    tag: 'div',
                    att: {
                        className: 'nav-item-wrapper',
                        'data-tab-id': tabId
                    },
                    child: [button]
                });

                nav.appendChild(buttonWrapper);
            });
            
            const activeButtons = nav.querySelectorAll('.active-nav');
            if (activeButtons.length > 1) {
                for (let i = 1; i < activeButtons.length; i++) {
                    activeButtons[i].classList.remove('active-nav');
                }
            }
        },
        getFrame: (frame) => {
            frame.className = 'modern-frame';

            let activeTab = tabs[activeTabId];

            if (activeTab?.disabled) {
                activeTabId = 'research-tab';
                activeTab = tabs['research-tab'];
            }

            if (activeTab && !activeTab.disabled) {
                const pageWrapper = $({
                    tag: 'div',
                    att: {
                        className: 'page-wrapper'
                    },
                    child: [activeTab.page()]
                });
                frame.appendChild(pageWrapper);
            } else {
                // Ultimate fallback
                frame.appendChild(Error());
            }
        }
    }

    // Only Header if root element exists
    const root = document.getElementById('root');
    if (root) {
        root.appendChild(Header());
    }

    return ($({
        tag: 'div',
        externalStyle: '/client/component/researcherComponent/style/user.css',
        child: [
            $({
                tag: 'div',
                att: {
                    className: 'modern-user-panel'
                },
                child: [
                    NavBar(Props),
                    Frame(Props)
                ]
            })
        ]
    }))
}