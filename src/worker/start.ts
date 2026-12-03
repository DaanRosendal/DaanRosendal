// Starts a model and waits for its stream to begin, so a model that hangs can be skipped for the next one. The binding takes no
// abort signal, so a model that is given up on is cancelled as soon as it does answer.
export async function startModel(start: () => Promise<unknown>, limitMs?: number): Promise<ReadableStream<Uint8Array>> {
  const run = (async () => {
    const result = await start();
    if (!(result instanceof ReadableStream)) throw new Error('Workers AI did not return a stream');
    return limitMs ? withFirstChunk(result) : (result as ReadableStream<Uint8Array>);
  })();
  if (!limitMs) return run;

  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`no answer within ${limitMs} ms`)), limitMs);
  });
  try {
    return await Promise.race([run, late]);
  } catch (error) {
    run.then((stream) => stream.cancel().catch(() => {}), () => {});
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

// Waits for the first chunk of a stream and gives back a stream that starts with it.
async function withFirstChunk(stream: ReadableStream<Uint8Array>): Promise<ReadableStream<Uint8Array>> {
  const reader = stream.getReader();
  const first = await reader.read();
  return new ReadableStream<Uint8Array>({
    start(controller) {
      if (first.done) controller.close();
      else controller.enqueue(first.value);
    },
    async pull(controller) {
      const next = await reader.read();
      if (next.done) controller.close();
      else controller.enqueue(next.value);
    },
    cancel: (reason) => reader.cancel(reason),
  });
}
