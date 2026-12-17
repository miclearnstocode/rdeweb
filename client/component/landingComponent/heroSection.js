import { $ } from '../../lib/lib.js';

const loadAnime = () => {
  return new Promise((resolve) => {
    if (typeof anime !== 'undefined') {
      resolve(anime);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/animejs@4.5.0/lib/anime.min.js';
    script.onload = () => resolve(window.anime);
    document.head.appendChild(script);
  });
};

export const HeroSection = () => {
  let numberRefs = [];

  const animateNumbers = () => {
    numberRefs.forEach(({ element, target, hasPlus }) => {
      const cleanTarget = parseInt(target.replace('+', ''));

      element.textContent = '0';

      const animObj = { value: 0 };
      
      window.anime({
        targets: animObj,
        value: cleanTarget,
        duration: 2000,
        easing: 'easeOutQuad',
        round: 1,
        update: () => {
          const displayValue = Math.round(animObj.value);
          element.textContent = hasPlus ? `${displayValue}+` : `${displayValue}`;
        }
      });
    });
  };

  return $({
    tag: 'section',
    att: { id: 'home', className: 'hero-section' },
    style: {
      padding: '80px 0',
      minHeight: '85vh',
      display: 'flex',
      alignItems: 'center',
      background: 'linear-gradient(135deg, var(--primary-navy) 0%, var(--primary-blue) 100%)',
      color: 'var(--white)',
      position: 'relative',
      overflow: 'hidden'
    },
    child: [
      $({
        tag: 'div',
        style: {
          position: 'absolute',
          top: '-20%',
          right: '-10%',
          width: '50%',
          height: '80%',
          borderRadius: '50%',
          background: 'rgba(255,255,255,0.05)',
          pointerEvents: 'none'
        }
      }),
      $({
        tag: 'img',
        att: { 
          src: '/client/images/roman2.png', 
          alt: 'Research and Innovation' 
        },
        style: {
          position: 'absolute',
          top: '60%',
          left: '75%', 
          transform: 'translate(-50%, -50%)',
          height: '90%',
          maxWidth: '100%',
          objectFit: 'contain',
          opacity: '0.35', 
          zIndex: '0', 
          pointerEvents: 'none'
        }
      }),
      $({
        tag: 'div',
        att: { className: 'container' },
        style: { 
          display: 'flex', 
          flexDirection: 'row', 
          alignItems: 'left', 
          justifyContent: 'flex-start', 
          gap: '50px',
          zIndex: 2, 
          position: 'relative',
          flexWrap: 'wrap',
          width: '100%',
          margin: '0'
        },
        child: [
          $({
            tag: 'div',
            style: { 
              flex: '1',
              maxWidth: '600px',
              display: 'flex', 
              flexDirection: 'column', 
              alignItems: 'flex-start', 
              gap: '25px',
              minWidth: '300px',
              margin: '0',
              marginLeft: '100px'
            },
            child: [
              $({
                tag: 'h1',
                text: 'Empowering Communities Through Research and Innovation',
                style: { fontSize: 'clamp(2.5rem, 4vw, 3.5rem)', fontWeight: '800', lineHeight: '1.2', margin: '0' }
              }),
              $({
                tag: 'p',
                text: 'The Research, Development, and Extension Office of Capiz State University is dedicated to generating knowledge, driving sustainable development, and serving the people of Panay and beyond.',
                style: { fontSize: '1.1rem', maxWidth: '550px', opacity: 0.9, lineHeight: '1.6', margin: '0' }
              }),
              $({
                tag: 'div',
                style: { display: 'flex', gap: '40px', flexWrap: 'wrap', marginTop: '10px' },
                child: [
                  statItem('150+', 'Research Studies', numberRefs),
                  statItem('40+', 'Extension Programs', numberRefs),
                  statItem('12', 'Partner Communities', numberRefs)
                ]
              }),
              $({
                tag: 'a',
                att: { href: '#centers' },
                text: 'Explore Our Centers',
                style: {
                  marginTop: '20px',
                  padding: '14px 36px',
                  background: 'var(--accent-orange)',
                  color: 'var(--white)',
                  borderRadius: '50px',
                  fontWeight: '600',
                  fontSize: '1rem',
                  textDecoration: 'none',
                  transition: 'var(--transition)',
                  boxShadow: '0 4px 15px rgba(245, 166, 35, 0.4)'
                },
                event: {
                  type: 'mouseenter',
                  method: (e) => { e.target.style.transform = 'translateY(-2px)'; e.target.style.boxShadow = '0 6px 20px rgba(245, 166, 35, 0.6)'; }
                },
                event2: {
                  type: 'mouseleave',
                  method: (e) => { e.target.style.transform = 'translateY(0)'; e.target.style.boxShadow = '0 4px 15px rgba(245, 166, 35, 0.4)'; }
                }
              })
            ]
          })
        ]
      }),
      $({
        tag: 'div',
        style: { display: 'none' },
        elementHandler: async () => {
          await loadAnime();
          setTimeout(animateNumbers, 300);
        }
      })
    ]
  });
};

const statItem = (targetNumber, label, refs) => {
  const hasPlus = targetNumber.includes('+');
  
  const numberSpan = $({
    tag: 'span',
    text: '0',
    style: { 
      fontSize: '2.5rem', 
      fontWeight: '800', 
      color: 'var(--accent-orange)',
      display: 'inline-block',
      minWidth: '60px',
      textAlign: 'center'
    }
  });

  refs.push({
    element: numberSpan,
    target: targetNumber,
    hasPlus: hasPlus
  });

  return $({
    tag: 'div',
    style: { 
      display: 'flex', 
      flexDirection: 'column', 
      alignItems: 'center', 
      gap: '4px',
      opacity: 0,
      transform: 'translateY(20px)',
      animation: 'statFadeIn 0.6s ease forwards',
      animationDelay: '0.3s'
    },
    child: [
      numberSpan,
      $({ tag: 'span', text: label, style: { fontSize: '0.95rem', opacity: 0.8 } })
    ]
  });
};

const styleEl = document.createElement('style');
styleEl.textContent = `
  @keyframes statFadeIn {
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
`;
document.head.appendChild(styleEl);