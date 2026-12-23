## Error Type
Recoverable Error

## Error Message
Hydration failed because the server rendered text didn't match the client. As a result this tree will be regenerated on the client. This can happen if a SSR-ed Client Component used:

- A server/client branch `if (typeof window !== 'undefined')`.
- Variable input such as `Date.now()` or `Math.random()` which changes each time it's called.
- Date formatting in a user's locale which doesn't match the server.
- External changing data without sending a snapshot of it along with the HTML.
- Invalid HTML tag nesting.

It can also happen if the client has a browser extension installed which messes with the HTML before React loaded.

https://react.dev/link/hydration-mismatch

  ...
    <SegmentViewNode type="page" pagePath="batch-oper...">
      <SegmentTrieNode>
      <ClientPageRoot Component={function BatchOperatorPage} serverProvidedParams={null}>
        <BatchOperatorPage params={Promise} searchParams={Promise}>
          <div className="app">
            <Header>
            <TopNav>
            <main className="main-content">
              <SlurryWrapper>
                <div className="sw-wrapper">
                  <div>
                  <div className="sw-content">
                    <div style={{display:"b..."}}>
                      <SlurrySection sharedBatches={[...]} setSharedBatches={function bound dispatchSetState} ...>
                        <div className="sl-wrapper">
                          <ConfirmSaveDialog>
                          <div>
                          <form className="sl-form" onSubmit={function handleSubmit}>
                            <div>
                            <SharedStatus date="2026-12-23" syncInfo={{at:null,error:""}}>
                              <div style={{margin:"6p...", ...}} role="status" aria-live="polite">
                                <span
                                  style={{
+                                   color: "#667085"
-                                   color: "rgb(180, 35, 24)"
-                                   font-weight: "600"
                                  }}
                                >
+                                 Connecting… / कनेक्ट हो रहा है…
-                                 ⚠ Select the Date to share this form with other operators and the admin / अन्य ऑपरेटर...
                            ...
            ...
    ...



    at span (<anonymous>:null:null)
    at SharedStatus (src/components/SharedStatus.jsx:47:15)
    at SlurrySection (src/components/SlurrySection.jsx:1029:9)
    at SlurryWrapper (src/components/SlurryWrapper.jsx:50:11)
    at BatchOperatorPage (src/app/batch-operator/page.js:13:9)

## Code Frame
  45 |     )
  46 |   } else {
> 47 |     content = <span style={{ color: '#667085' }}>Connecting… / कनेक्ट हो रहा है…</span>
     |               ^
  48 |   }
  49 |   return (
  50 |     <div style={{ margin: '6px 0 10px', fontSize: 12 }} role="status" aria-live="polite">

Next.js version: 16.5.1 (Turbopack)
