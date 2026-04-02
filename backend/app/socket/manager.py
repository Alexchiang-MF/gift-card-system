import socketio

sio = socketio.AsyncServer(
    async_mode="asgi",
    cors_allowed_origins="*",
    logger=False,
    engineio_logger=False,
)


async def broadcast(room: str, event: str, data: dict) -> None:
    await sio.emit(event, data, room=room)
