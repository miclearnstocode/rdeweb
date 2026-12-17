import { $ } from "../../../../lib/lib.js";
import { Content } from "./entrySummary.js";

export const Forwarded = (mainFrame, leftPDiv = null) => {
        const label = $({
            tag: 'div',
            style: {
                height: 'fit-content',
                width: 'fit-content',
                fontFamily: 'arial black,sans-serif',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                margin: '1vh auto auto',
                fontSize: '1.2vw',
                letterSpacing: '1px'
            },
            text: 'Accepted Documents'
        })
        return ($({
            tag: 'div',
            style: {
                width: '49.9%',
                height: '100%',
                backgroundColor: '#f8f9fa',
                margin: 'auto',
                marginRight: '0',
                position:'relative',
                borderRadius: '15px',
            },
            child: [
                label,
                Content(mainFrame, leftPDiv),
            ]
        }))
    }