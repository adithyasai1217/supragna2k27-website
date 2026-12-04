const debouncedHandler = (callback: () => void, period: number) => {
    let timer: ReturnType<typeof setTimeout>;
    return () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
            callback();
        }, period);
    };
}

export default debouncedHandler;