# Local server for development. Unlike python3 -m http.server it makes the browser ask for every file
# again: otherwise it mixes old modules from its cache with new ones, and the game stops with an error.
import functools, http.server, os, sys

class Handler( http.server.SimpleHTTPRequestHandler ):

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
