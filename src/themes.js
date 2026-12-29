import React from 'react';
import { BOARD_THEMES, PIECE_THEMES, renderPiecePreview } from './themes';

const el = React.createElement;

export default function LeftPanel(props) {
  const {
    user, elo, authInputUser, setAuthInputUser, authInputPass, setAuthInputPass,
    handleAuth, logout, friends, incomingRequests, outgoingRequests,
    friendInput, setFriendInput, sendFriendRequest, respondToRequest,
    activeDmFriend, setActiveDmFriend, dmMessages, dmInput, setDmInput, sendDm,
    createOnlineRoom, boardTheme, setBoardTheme, pieceStyle, setPieceStyle,
    showHints, setShowHints, flipped, setFlipped, styles
  } = props;

  return el('div', { style: styles.leftSidebar },
    // Brand & Rating Card
    el('div', { style: styles.brandCard },
      el('div', { style: styles.logo }, 'ChessNChess'),
      el('div', { style: styles.badge }, '100% Free • No Paywalls'),
      el('div', { style: styles.eloPill }, 'Your Rating: ', el('strong', null, elo))
    ),

    // Account Section
    el('div', { style: styles.panel },
      el('div', { style: styles.sectionHeader }, 'Account'),
      !user
        ? el('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px' } },
            el('input', { style: styles.input, placeholder: 'Username', value: authInputUser, onChange: (e) => setAuthInputUser(e.target.value) }),
            el('input', { style: styles.input, type: 'password', placeholder: 'Password', value: authInputPass, onChange: (e) => setAuthInputPass(e.target.value) }),
            el('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' } },
              el('div', { style: styles.activeBtn, onClick: () => handleAuth(false) }, 'Log In'),
              el('div', { style: styles.secondaryBtn, onClick: () => handleAuth(true) }, 'Sign Up')
            )
          )
        : el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
            el('span', { style: { fontSize: '13px' } }, 'Signed in: ', el('strong', null, user)),
            el('div', { style: styles.smallBtn, onClick: logout }, 'Log Out')
          )
    ),

    // Friends, Requests & Direct Messages Section
    el('div', { style: styles.panel },
      el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
        el('div', { style: styles.sectionHeader }, 'Friends & Inbox'),
        incomingRequests.length > 0 && el('span', { style: styles.notifBadge }, incomingRequests.length + ' New')
      ),
      !user
        ? el('div', { style: styles.label }, 'Sign in above to add friends and chat.')
        : el('div', { style: { display: 'flex', flexDirection: 'column', gap: '8px' } },
            el('div', { style: { display: 'flex', gap: '6px' } },
              el('input', { style: { ...styles.input, flex: 1 }, placeholder: 'Add username...', value: friendInput, onChange: (e) => setFriendInput(e.target.value) }),
              el('div', { style: styles.activeBtn, onClick: sendFriendRequest }, 'Add')
            ),

            // Incoming Friend Requests
            incomingRequests.map((req) =>
              el('div', { key: req.id, style: styles.notifRow },
                el('span', null, el('strong', null, req.user_name), ' wants to be friends'),
                el('div', { style: { display: 'flex', gap: '4px' } },
                  el('div', { style: styles.smallGreen, onClick: () => respondToRequest(req.id, true) }, '✓'),
                  el('div', { style: styles.smallRed, onClick: () => respondToRequest(req.id, false) }, '✕')
                )
              )
            ),

            // Friends List with Chat & Challenge Buttons
            friends.length === 0
              ? el('div', { style: styles.label }, 'No friends yet.' + (outgoingRequests.length ? ' (Pending: ' + outgoingRequests.map((r) => r.friend_name).join(', ') + ')' : ''))
              : friends.map((fName) =>
                  el('div', { key: fName, style: styles.friendRow },
                    el('span', { style: { fontWeight: '600', fontSize: '13px' } }, fName),
                    el('div', { style: { display: 'flex', gap: '4px' } },
                      el('div', {
                        style: activeDmFriend === fName ? styles.smallGreen : styles.smallBtn,
                        onClick: () => setActiveDmFriend(activeDmFriend === fName ? '' : fName)
                      }, 'Chat'),
                      el('div', { style: styles.smallBlue, onClick: createOnlineRoom }, 'Play')
                    )
                  )
                ),

            // Friend Direct Message Box
            activeDmFriend && el('div', { style: styles.dmBox },
              el('div', { style: styles.label }, 'Chat with ' + activeDmFriend + ':'),
              el('div', { style: styles.chatScroll },
                dmMessages.length === 0
                  ? el('div', { style: styles.label }, 'No messages yet.')
                  : dmMessages.map((m) =>
                      el('div', { key: m.id, style: { fontSize: '12px', marginBottom: '4px' } },
                        el('strong', { style: { color: m.sender === user ? '#81b64c' : '#5c9ce6' } }, m.sender + ': '),
                        m.text
                      )
                    )
              ),
              el('div', { style: { display: 'flex', gap: '4px' } },
                el('input', {
                  style: { ...styles.input, flex: 1, padding: '5px 8px' },
                  placeholder: 'Message...',
                  value: dmInput,
                  onChange: (e) => setDmInput(e.target.value),
                  onKeyDown: (e) => e.key === 'Enter' && sendDm()
                }),
                el('div', { style: styles.smallBlue, onClick: sendDm }, 'Send')
              )
            )
          )
    ),

    // Board & Piece Visual Settings (with Live Previews!)
    el('div', { style: styles.panel },
      el('div', { style: styles.sectionHeader }, 'Board & Pieces'),

      el('div', { style: styles.label }, 'Board Theme:'),
      el('div', { style: styles.swatchGrid },
        Object.entries(BOARD_THEMES).map(([k, v]) =>
          el('div', {
            key: k,
            title: v.name,
            onClick: () => setBoardTheme(k),
            style: {
              height: '26px', borderRadius: '5px', cursor: 'pointer', overflow: 'hidden', display: 'flex',
              border: boardTheme === k ? '2px solid #81b64c' : '1px solid #444'
            }
          },
            el('div', { style: { flex: 1, backgroundColor: v.light } }),
            el('div', { style: { flex: 1, backgroundColor: v.dark } })
          )
        )
      ),

      el('div', { style: { ...styles.label, marginTop: '6px' } }, 'Piece Set (Click to Preview):'),
      el('div', { style: { display: 'flex', flexDirection: 'column', gap: '5px' } },
        Object.entries(PIECE_THEMES).map(([k, v]) =>
          el('div', {
            key: k,
            onClick: () => setPieceStyle(k),
            style: {
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '6px 10px', borderRadius: '6px', cursor: 'pointer',
              backgroundColor: pieceStyle === k ? '#363431' : '#161512',
              border: pieceStyle === k ? '1px solid #81b64c' : '1px solid #2c2a27'
            }
          },
            el('span', { style: { fontSize: '12px', fontWeight: '600' } }, v.name),
            renderPiecePreview(k)
          )
        )
      ),

      el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' } },
        el('label', { style: { fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' } },
          el('input', { type: 'checkbox', checked: showHints, onChange: (e) => setShowHints(e.target.checked) }),
          'Move Dots'
        ),
        el('div', { style: styles.smallBtn, onClick: () => setFlipped(!flipped) }, 'Flip Board')
      )
    )
  );
}
