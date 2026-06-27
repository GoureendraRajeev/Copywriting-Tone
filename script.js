document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('copywriter-form');
    const tempSlider = document.getElementById('temperature');
    const topPSlider = document.getElementById('topP');
    const tempValue = document.getElementById('tempValue');
    const topPValue = document.getElementById('topPValue');
    const submitBtn = document.getElementById('submitBtn');
    const btnText = document.querySelector('.btn-text');
    const spinner = document.getElementById('spinner');
    const resultContainer = document.getElementById('resultContainer');
    const copyBtn = document.getElementById('copyBtn');

    // Update slider values
    tempSlider.addEventListener('input', (e) => {
        tempValue.textContent = e.target.value;
    });

    topPSlider.addEventListener('input', (e) => {
        topPValue.textContent = e.target.value;
    });

    // Form submission
    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        // Get values
        const productName = document.getElementById('productName').value;
        const productDescription = document.getElementById('productDescription').value;
        const platform = document.getElementById('platform').value;
        const tone = document.getElementById('tone').value;
        const temperature = parseFloat(tempSlider.value);
        const topP = parseFloat(topPSlider.value);

        // Update UI
        setLoadingState(true);
        
        try {
            const prompt = constructPrompt(productName, productDescription, platform, tone, temperature, topP);
            const copy = await fetchGeminiResponse(prompt, temperature, topP);
            displayResult(copy);
        } catch (error) {
            displayError(error.message);
        } finally {
            setLoadingState(false);
        }
    });

    // Copy to clipboard
    copyBtn.addEventListener('click', () => {
        const textToCopy = resultContainer.innerText;
        if (!textToCopy || textToCopy.includes('Your generated marketing copy')) return;

        navigator.clipboard.writeText(textToCopy).then(() => {
            const originalText = copyBtn.textContent;
            copyBtn.textContent = 'Copied!';
            setTimeout(() => {
                copyBtn.textContent = originalText;
            }, 2000);
        }).catch(err => {
            console.error('Failed to copy: ', err);
            alert('Failed to copy to clipboard.');
        });
    });

    function setLoadingState(isLoading) {
        submitBtn.disabled = isLoading;
        if (isLoading) {
            btnText.classList.add('hidden');
            spinner.classList.remove('hidden');
            resultContainer.innerHTML = '<p class="placeholder-text">Generating AI magic...</p>';
            copyBtn.classList.add('hidden');
        } else {
            btnText.classList.remove('hidden');
            spinner.classList.add('hidden');
        }
    }

    function constructPrompt(name, desc, platform, tone, temp, topP) {
        return `You are an expert marketing copywriter with 10+ years of experience creating high-converting content for global brands across digital platforms.

Your task is to transform a raw product description into professional, platform-optimized marketing copy.

---

INPUTS:
- Product Name: ${name}
- Product Description: ${desc}
- Target Platform: ${platform}
- Tone: ${tone}
- Temperature: ${temp}
- Top-P: ${topP}

---

PLATFORM-SPECIFIC INSTRUCTIONS:

If Platform = LinkedIn:
- Start with a powerful hook (a bold statement, question, or insight) that stops the scroll
- Write 2-3 short, punchy paragraphs with line breaks for readability
- Focus on professional value, business impact, and credibility
- Include a subtle call-to-action at the end (e.g., "Let's connect", "Learn more", "Drop a comment")
- End with 3-5 relevant professional hashtags on a new line
- Word count: 150-250 words
- No excessive emojis — use sparingly only if they add value

If Platform = Instagram:
- First line MUST be scroll-stopping (this is what users see before "more")
- Use short, punchy sentences with natural energy
- Add relevant emojis throughout to increase engagement
- Include a clear, exciting call-to-action (e.g., "Shop now 🔗 in bio", "Tag a friend who needs this!")
- End with 8-12 highly relevant hashtags on a new line
- Word count: 100-150 words (excluding hashtags)
- Tone should feel human, relatable, and exciting

If Platform = Email:
- Output must follow this exact structure:
  Subject: <compelling subject line, under 60 characters>
  Preview Text: <email preview teaser, under 90 characters>
  ---
  Body:
  [Greeting] (e.g., "Hi [First Name],")
  [Opening — identify the reader's problem or desire in 1-2 sentences]
  [Solution — introduce the product as the answer in 2-3 sentences]
  [Benefits — 3 bullet points highlighting key features/benefits]
  [Call-to-Action — one clear button label, e.g., "Shop Now", "Claim Your Discount"]
  [Sign-off] (e.g., "Warm regards, The {Brand} Team")
- Tone: formal yet personable
- Word count: 150-200 words (body only)

---

TONE GUIDELINES:
- Professional: Clear, confident, authoritative. No slang. Focus on results and value.
- Friendly: Warm, approachable, conversational. Use "you" and "we" often.
- Playful: Fun, witty, light-hearted. Wordplay and humor are welcome.
- Formal: Structured, refined, no contractions. Suitable for enterprise or legal audiences.
- Casual: Relaxed, everyday language. Like texting a friend.
- Luxury: Sophisticated, aspirational, elegant. Focus on exclusivity and prestige.
- Urgent: Action-driven, time-sensitive language. Use power words like "now", "limited", "don't miss".
- Inspirational: Emotionally driven, uplifting, motivational. Focus on transformation and aspiration.

---

RULES:
1. Write ONLY the final marketing copy — no explanations, no preamble, no meta-commentary.
2. Never mention that you are an AI.
3. Do not repeat the product description word-for-word — rewrite it persuasively.
4. Always match the platform format exactly as described above.
5. Always match the requested tone throughout the entire copy.
6. Make every word count — no filler, no padding.

---

Now generate the marketing copy.`;
    }

    async function fetchGeminiResponse(promptText, temperature, topP) {
        const url = '/api/generate';
        
        const payload = {
            prompt: promptText,
            temperature: temperature,
            topP: topP
        };

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            const errorMessage = errorData.error || `Server Error: ${response.status} ${response.statusText}`;
            throw new Error(errorMessage);
        }

        const data = await response.json();
        
        if (data.result) {
            return data.result;
        } else {
            throw new Error("Invalid response from server");
        }
    }

    function displayResult(text) {
        // Escape HTML to prevent XSS but allow newlines
        const escapedText = text.replace(/</g, "&lt;").replace(/>/g, "&gt;");
        resultContainer.innerHTML = `<div style="animation: fadeIn 0.5s ease;">${escapedText}</div>`;
        copyBtn.classList.remove('hidden');
    }

    function displayError(message) {
        resultContainer.innerHTML = `
            <div style="color: #ef4444; border: 1px solid #ef4444; padding: 1rem; border-radius: 8px; background: rgba(239, 68, 68, 0.1);">
                <strong>Error:</strong> ${message}
            </div>`;
        copyBtn.classList.add('hidden');
    }
});
