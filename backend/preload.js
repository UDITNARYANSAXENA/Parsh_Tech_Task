import buffer from "buffer";

// Node 25/26 removed buffer.SlowBuffer, which older jsonwebtoken -> buffer-equal-constant-time expects.
if (!buffer.SlowBuffer) {
  buffer.SlowBuffer = buffer.Buffer;
}
