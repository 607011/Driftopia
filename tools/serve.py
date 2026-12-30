# Local server for development. Unlike python3 -m http.server it makes the browser ask for every file
# again: otherwise it mixes old modules from its cache with new ones, and the game stops with an error.
# Puts the git branch on the start page as well, bottom left. It is not part of the game, so it never gets online.
import functools, html, http.server, io, os, subprocess, sys

def branch():
	for ask in [ 'symbolic-ref', '--short', '-q', 'HEAD' ], [ 'rev-parse', '--short', 'HEAD' ]:   # a commit without a branch: its number
		try: name = subprocess.run( [ 'git', '-C', root, *ask ], capture_output = True, text = True, timeout = 2 ).stdout.strip()
		except ( OSError, subprocess.SubprocessError ): return ''
		if name: return name
	return ''

BADGE = '''<style>#branch{position:fixed;left:12px;bottom:12px;z-index:6;padding:2px 10px;background:var(--night);color:var(--white);border:2px solid var(--pink);font-size:16px;pointer-events:none}
body:not(.waiting):not(:has(#menu:not([hidden]) #mainpage:not([hidden]))) #branch{display:none}</style><div id="branch">%s</div>
</body>'''

class Handler( http.server.SimpleHTTPRequestHandler ):

	def send_head( self ):

		name = branch() if self.path.split( '?' )[ 0 ] in ( '/', '/index.html' ) else ''
		if not name: return super().send_head()
		with open( os.path.join( root, 'index.html' ), encoding = 'utf-8' ) as f: page = f.read()
		page = page.replace( '</body>', BADGE % html.escape( name ) ).encode()
		self.send_response( 200 )
		self.send_header( 'Content-Type', 'text/html; charset=utf-8' )
		self.send_header( 'Content-Length', str( len( page ) ) )
		self.end_headers()
		return io.BytesIO( page )

	def end_headers( self ):
		self.send_header( 'Cache-Control', 'no-cache' )
		super().end_headers()

class Server( http.server.ThreadingHTTPServer ):

	request_queue_size = 128   # five by default, the browser asks for far more files at once and gets some refused

root = os.path.dirname( os.path.dirname( os.path.abspath( __file__ ) ) )
port = int( sys.argv[ 1 ] ) if len( sys.argv ) > 1 else 8000
print( f'http://localhost:{ port }' )
try: Server( ( '', port ), functools.partial( Handler, directory = root ) ).serve_forever()
except KeyboardInterrupt: pass
