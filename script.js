document.addEventListener('DOMContentLoaded', () => {
    const chatContainer = document.getElementById('chat-container');
    const promptInput = document.getElementById('prompt-input');
    const generateBtn = document.getElementById('generate-btn');
    const errorMsg = document.getElementById('error-msg');
    const welcomeScreen = document.getElementById('welcome-screen');

    // Auto-resize textarea
    promptInput.addEventListener('input', function() {
        this.style.height = 'auto';
        this.style.height = (this.scrollHeight) + 'px';
    });

    const showError = (msg) => {
        errorMsg.textContent = msg;
        errorMsg.classList.remove('hidden');
        setTimeout(() => {
            errorMsg.classList.add('hidden');
        }, 3000);
    };

    const addMessage = (content, isUser = false) => {
        if (welcomeScreen) welcomeScreen.style.display = 'none';

        const messageDiv = document.createElement('div');
        messageDiv.className = `flex flex-col ${isUser ? 'items-end' : 'items-start'} space-y-2 mb-6 message-bubble`;

        const bubble = document.createElement('div');
        bubble.className = `px-4 py-3 rounded-2xl ${isUser 
            ? 'bg-purple-600/20 border border-purple-500/30 text-purple-100' 
            : 'glass text-slate-200'} max-w-full`;
        
        bubble.innerHTML = content;
        messageDiv.appendChild(bubble);
        chatContainer.appendChild(messageDiv);
        
        // Scroll to bottom
        chatContainer.scrollTop = chatContainer.scrollHeight;
        
        return messageDiv;
    };

    const generateImage = async (useFlux = true) => {
        const prompt = promptInput.value.trim();
        
        if (!prompt) {
            showError('Please enter a description!');
            return;
        }

        // Add user message only if it's the first attempt for this prompt
        // We can detect this if the input is not empty (it's cleared after first send)
        if (promptInput.value !== '') {
            addMessage(prompt, true);
            promptInput.value = '';
            promptInput.style.height = 'auto';
        }

        // Add or reuse "Generating" message
        let loadingMsg = chatContainer.querySelector('.loading-msg');
        if (!loadingMsg) {
            loadingMsg = addMessage(`
                <div class="flex items-center gap-3">
                    <div class="w-2 h-2 bg-cyan-400 rounded-full animate-bounce"></div>
                    <div class="w-2 h-2 bg-purple-400 rounded-full animate-bounce [animation-delay:-.3s]"></div>
                    <div class="w-2 h-2 bg-cyan-400 rounded-full animate-bounce [animation-delay:-.5s]"></div>
                    <span class="loading-text text-sm font-medium text-cyan-400/80 italic">Generating your masterpiece...</span>
                </div>
            `, false);
            loadingMsg.classList.add('loading-msg');
        } else {
            loadingMsg.querySelector('.loading-text').textContent = useFlux ? 'Generating (Flux)...' : 'Retrying (Turbo)...';
        }

        // Generate URL (Using direct image domain for better stability)
        const seed = Math.floor(Math.random() * 1000000);
        // Direct domain often works better than the /p/ redirect
        let imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=1024&height=1024&seed=${seed}&nologo=true`;
        if (useFlux) {
            imageUrl += '&model=flux';
        }

        const imgElement = document.createElement('img');
        
        // Add a timeout in case the image never triggers onload/onerror
        const timeout = setTimeout(() => {
            if (!imgElement.complete) {
                imgElement.onerror();
            }
        }, 15000); // 15s timeout

        imgElement.onload = () => {
            clearTimeout(timeout);
            loadingMsg.classList.remove('loading-msg');
            imgElement.className = "w-full h-auto rounded-xl display-block transition-opacity duration-500";
            
            loadingMsg.querySelector('.glass').innerHTML = `
                <div class="space-y-4">
                    <div class="relative group image-container rounded-xl overflow-hidden glow-purple transition-all duration-500">
                        <div class="image-wrapper"></div>
                        <div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-sm">
                            <button class="download-btn-desktop px-6 py-2 bg-white text-black font-bold rounded-full hover:bg-cyan-400 hover:text-white transition-colors flex items-center gap-2">
                                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                    <path fill-rule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clip-rule="evenodd" />
                                </svg>
                                Download
                            </button>
                        </div>
                    </div>
                    <p class="text-xs text-slate-500 italic px-1">Prompt: ${prompt} ${useFlux ? '(Flux)' : '(Turbo)'}</p>
                    <button class="download-btn-mobile md:hidden w-full py-2 bg-slate-800 border border-white/10 rounded-lg text-sm flex items-center justify-center gap-2">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                            <path fill-rule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clip-rule="evenodd" />
                        </svg>
                        Download Image
                    </button>
                </div>
            `;
            loadingMsg.querySelector('.image-wrapper').appendChild(imgElement);
            
            const downloadBtns = loadingMsg.querySelectorAll('.download-btn-desktop, .download-btn-mobile');
            downloadBtns.forEach(btn => {
                btn.addEventListener('click', () => downloadImage(imageUrl, prompt.slice(0, 20)));
            });

            chatContainer.scrollTop = chatContainer.scrollHeight;
        };

        imgElement.onerror = () => {
            clearTimeout(timeout);
            if (useFlux) {
                // If Flux failed, try automatically with the default model
                console.log("Flux model failed, retrying with default model...");
                generateImage(false);
            } else {
                loadingMsg.classList.remove('loading-msg');
                loadingMsg.querySelector('.glass').innerHTML = `
                    <div class="text-red-400 flex flex-col gap-2 p-2">
                        <div class="flex items-center gap-2">
                            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clip-rule="evenodd" />
                            </svg>
                            <span class="font-bold">Model Unreachable</span>
                        </div>
                        <p class="text-xs opacity-80">The AI service is currently unavailable. This might be due to a slow internet connection or service downtime.</p>
                        <div class="flex gap-2 mt-1">
                            <button onclick="location.reload()" class="text-xs bg-white/10 hover:bg-white/20 px-3 py-1 rounded transition-colors underline">Refresh App</button>
                        </div>
                    </div>
                `;
            }
        };

        // Start loading
        imgElement.src = imageUrl;
    };

    // Improved Download function
    window.downloadImage = async (url, filename) => {
        try {
            // First try direct download via anchor
            const link = document.createElement('a');
            link.href = url;
            link.download = `${filename.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_neonai.jpg`;
            link.target = '_blank'; // Fallback if download doesn't trigger
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            // If that fails to be helpful (e.g. just opens in new tab), try blob
            // But fetch often hits CORS if not explicitly allowed by the server
        } catch (e) {
            console.error('Download failed', e);
            window.open(url, '_blank');
        }
    };

    generateBtn.addEventListener('click', generateImage);
    promptInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            generateImage();
        }
    });
});
