from app.socket.manager import sio


@sio.event
async def connect(sid, environ):
    pass


@sio.event
async def disconnect(sid):
    pass


@sio.event
async def join_room(sid, data):
    room = data.get("room")
    if room in ("room:receipt", "room:allocation", "room:inventory", "room:documents"):
        await sio.enter_room(sid, room)
        await sio.emit("joined", {"room": room}, to=sid)


@sio.event
async def leave_room(sid, data):
    room = data.get("room")
    await sio.leave_room(sid, room)
