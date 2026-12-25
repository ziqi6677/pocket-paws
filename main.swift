import AppKit
import WebKit

final class PetWindow: NSWindow {
    override var canBecomeKey: Bool { true }
}
final class NoRedirect: NSObject, URLSessionTaskDelegate {
    func urlSession(_ session: URLSession, task: URLSessionTask, willPerformHTTPRedirection response: HTTPURLResponse, newRequest request: URLRequest, completionHandler: @escaping (URLRequest?) -> Void) {
        completionHandler(nil)
    }
}
final class Companion: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKScriptMessageHandlerWithReply, WKNavigationDelegate {
    let win = PetWindow(contentRect: NSRect(x:0,y:0,width:320,height:360), styleMask:.borderless, backing:.buffered, defer:false)
    let page = Bundle.main.url(forResource:"pet",withExtension:"html")!
    var web: WKWebView!
    var care = false, previous = ""
    var drag: NSPoint?
    var chat: URLSessionDataTask?
    let session = URLSession(configuration:.ephemeral,delegate:NoRedirect(),delegateQueue:.main)
    let status = NSStatusBar.system.statusItem(withLength:NSStatusItem.squareLength)
    func installMenu(){
        status.button?.image=NSImage(systemSymbolName:"pawprint.fill",accessibilityDescription:"Pocket Paws")
        if status.button?.image == nil {status.button?.title="🐾"}
        status.button?.toolTip="口袋爪爪 1.3.1"
        let menu=NSMenu()
        menu.addItem(withTitle:"找回宠物",action:#selector(reveal),keyEquivalent:"").target=self
        menu.addItem(withTitle:"重新加载宠物",action:#selector(refreshPet),keyEquivalent:"").target=self
        menu.addItem(.separator())
        menu.addItem(withTitle:"退出口袋爪爪",action:#selector(NSApplication.terminate(_:)),keyEquivalent:"q").target=NSApp
        status.menu=menu
    }
    @objc func reveal(){
        reset()
        win.ignoresMouseEvents=false
        win.orderFrontRegardless()
        web.evaluateJavaScript("if(typeof speak==='function') speak('我在这里呀！')")
    }
    @objc func refreshPet(){
        reveal()
        previous=""
        web.reload()
    }
    func applicationShouldHandleReopen(_ sender:NSApplication,hasVisibleWindows flag:Bool)->Bool {
        reveal()
        return true
    }
    func webViewWebContentProcessDidTerminate(_ webView:WKWebView){refreshPet()}
    func start(){
        installMenu()
        let config = WKWebViewConfiguration()
        config.userContentController.add(self,name:"pet")
        config.userContentController.addScriptMessageHandler(self,contentWorld:.page,name:"model")
        web = WKWebView(frame:win.frame,configuration:config)
        web.navigationDelegate=self
        web.setValue(false,forKey:"drawsBackground")
        win.isOpaque=false
        win.backgroundColor = .clear
        win.hasShadow=false
        win.level = .floating
        win.collectionBehavior = [.canJoinAllSpaces,.fullScreenAuxiliary]
        win.contentView=web
        web.loadFileURL(page,allowingReadAccessTo:page.deletingLastPathComponent())
        reset()
        win.orderFrontRegardless()
    }
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy)->Void){
        decisionHandler(action.request.url?.path == page.path && action.request.url?.isFileURL == true ? .allow : .cancel)
    }
    func reset(){
        guard let f=(NSScreen.screens.first { $0.frame.contains(NSEvent.mouseLocation) } ?? NSScreen.main)?.visibleFrame else{return}
        win.setFrameOrigin(NSPoint(x:f.maxX-345,y:f.minY+25))
    }
    func userContentController(_ c:WKUserContentController,didReceive m:WKScriptMessage,replyHandler:@escaping (Any?,String?)->Void){
        guard m.frameInfo.isMainFrame, let data=m.body as? [String:String],
              let url=URL(string:data["url"] ?? ""),let host=url.host,
              url.user == nil,url.password == nil,
              url.scheme=="https" || (url.scheme=="http" && ["localhost","127.0.0.1","::1","[::1]"].contains(host)),
              let body=data["body"] else {replyHandler(nil,"Invalid address");return}
        var req=URLRequest(url:url,timeoutInterval:44)
        req.httpMethod="POST"
        req.httpBody=Data(body.utf8)
        req.httpShouldHandleCookies=false
        req.setValue("application/json",forHTTPHeaderField:"Content-Type")
        if let key=data["key"], !key.isEmpty {req.setValue("Bearer "+key,forHTTPHeaderField:"Authorization")}
        chat?.cancel()
        chat=session.dataTask(with:req){ bytes,response,_ in
            guard let code=(response as? HTTPURLResponse)?.statusCode,let bytes=bytes else {replyHandler(nil,"Connection failed");return}
            replyHandler(["status":code,"text":String(decoding:bytes,as:UTF8.self)],nil)
        }
        chat?.resume()
    }
    func userContentController(_ c:WKUserContentController,didReceive m:WKScriptMessage){
        guard m.frameInfo.isMainFrame,let s=m.body as? String else{return}
        let p=NSEvent.mouseLocation,o=win.frame.origin
        switch s {
        case "stopChat":chat?.cancel()
        case "focus":NSApp.activate(ignoringOtherApps:true);win.makeKeyAndOrderFront(nil);win.makeFirstResponder(web)
        case "bell":NSSound.beep()
        case "reset":reset()
        case "quit":NSApp.terminate(nil)
        case "top:on","top:off":win.level = s=="top:on" ? .floating : .normal
        case "care:on","care:off":care=s=="care:on"
        case "drag:start":drag=NSPoint(x:p.x-o.x,y:p.y-o.y)
        case "drag:move":if let d=drag {win.setFrameOrigin(NSPoint(x:p.x-d.x,y:p.y-d.y))}
        case "drag:end":drag=nil
        case "west","east":
            if drag==nil,let f=win.screen?.visibleFrame {
                let x=o.x+(s=="east" ? 6 : -6)
                if x>=f.minX && x+320<=f.maxX {win.setFrameOrigin(NSPoint(x:x,y:o.y))}
            }
        case "sense","interactive":
            let x=Int(p.x-o.x),y=Int(360-p.y+o.y)
            win.ignoresMouseEvents = s=="sense" && !((36...284).contains(x) && (67...288).contains(y) || (10...310).contains(x) && (288...355).contains(y))
            let idle=care ? CGEventSource.secondsSinceLastEventType(.combinedSessionState,eventType:CGEventType(rawValue:UInt32.max) ?? .mouseMoved) : 0
            let call="sense(\(x),\(y),\(idle.isFinite ? floor(idle) : 0))"
            if previous != call {previous=call;web.evaluateJavaScript(call)}
        default:
            let ids=["打开计算器":"com.apple.calculator","打开日历":"com.apple.iCal","打开备忘录":"com.apple.Notes"]
            if let id=ids[s],let url=NSWorkspace.shared.urlForApplication(withBundleIdentifier:id){NSWorkspace.shared.open(url)}
        }
    }
}
let app=NSApplication.shared
app.setActivationPolicy(.accessory)
let pet=Companion()
app.delegate=pet
pet.start()
app.run()
