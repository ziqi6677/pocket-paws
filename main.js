ObjC.import('AppKit');
ObjC.import('WebKit');
ObjC.import('CoreGraphics');
var previous='',care=false;
var preload = $.WKWebViewConfiguration.alloc.init;

ObjC.registerSubclass({name:'PawsWindow',superclass:'NSWindow',methods:{canBecomeKeyWindow:{types:['bool',[]],implementation:function(){return true;}}}});
var win, web, startMouse, startOrigin;
function resetPosition(){var f=$.NSScreen.mainScreen.visibleFrame;win.setFrameOrigin($.NSMakePoint(f.origin.x+f.size.width-345,f.origin.y+25));}
ObjC.registerSubclass({name:'PocketPawsBridge',methods:{'userContentController:didReceiveScriptMessage:':{types:['void',['id','id']],implementation:function(controller,message){var s=ObjC.unwrap(message.body);
if(s==='care:on')care=true;
if(s==='care:off')care=false;
if(s==='sense'||s==='interactive'){
  var mouse=$.NSEvent.mouseLocation,origin=win.frame.origin;
  var x=Math.round(mouse.x-origin.x),y=Math.round(360-mouse.y+origin.y);
  win.setIgnoresMouseEvents(s==='sense'&&!(x>=36&&x<=284&&y>=67&&y<=288||x>=15&&x<=305&&y>=288&&y<=355));
  var idle=care?Math.floor($.CGEventSourceSecondsSinceLastEventType(1,4294967295)):0;
  var call='sense('+[x,y,idle].join(',')+')';
  if(call!==previous){
    previous=call;
    web.evaluateJavaScriptCompletionHandler(call,function(result,error){});
  }
}
if((s==='east'||s==='west')&&!startMouse){
  var frame=win.screen.visibleFrame,at=win.frame.origin;
  var next=at.x+(s==='east'?6:-6);
  if(next>=frame.origin.x&&next+320<=frame.origin.x+frame.size.width)
    win.setFrameOrigin($.NSMakePoint(next,at.y));
}
if(s==='focus'){
  $.NSApplication.sharedApplication.activateIgnoringOtherApps(true);
  win.makeKeyAndOrderFront(null);
  win.makeFirstResponder(web);
}
if(s==='bell')$.NSBeep();
var apps={'打开计算器':'com.apple.calculator','打开日历':'com.apple.iCal','打开备忘录':'com.apple.Notes'};
if(Object.prototype.hasOwnProperty.call(apps,s)){
  var url=$.NSWorkspace.sharedWorkspace.URLForApplicationWithBundleIdentifier(apps[s]);
  if(!url || !$.NSWorkspace.sharedWorkspace.openURL(url))$.NSBeep();
}
if(s==='quit')$.NSApplication.sharedApplication.terminate(null);if(s==='reset')resetPosition();if(s==='top:on')win.setLevel(3);if(s==='top:off')win.setLevel(0);if(s==='drag:start'){startMouse=$.NSEvent.mouseLocation;startOrigin=win.frame.origin;}if(s==='drag:move'&&startMouse){var p=$.NSEvent.mouseLocation;win.setFrameOrigin($.NSMakePoint(startOrigin.x+p.x-startMouse.x,startOrigin.y+p.y-startMouse.y));}if(s==='drag:end')startMouse=null;}}}});
function run(argv){var app=$.NSApplication.sharedApplication;app.setActivationPolicy(1);var config=$.WKWebViewConfiguration.alloc.init;var bridge=$.PocketPawsBridge.alloc.init;config.userContentController.addScriptMessageHandlerName(bridge,'pet');win=$.PawsWindow.alloc.initWithContentRectStyleMaskBackingDefer($.NSMakeRect(0,0,320,360),0,2,false);win.setOpaque(false);win.setBackgroundColor($.NSColor.clearColor);win.setHasShadow(false);win.setLevel(3);win.setCollectionBehavior(1|256);win.setTitle('口袋爪爪');win.setReleasedWhenClosed(false);web=$.WKWebView.alloc.initWithFrameConfiguration($.NSMakeRect(0,0,320,360),config);web.setValueForKey(false,'drawsBackground');win.setContentView(web);var url=$.NSURL.fileURLWithPath(argv[0]);web.loadFileURLAllowingReadAccessToURL(url,url.URLByDeletingLastPathComponent);resetPosition();win.orderFrontRegardless;app.run;}
