// Printing and downloading checkpoint QR codes. The QR holds the checkpoint id,
// which is what the guard terminal reads when a guard scans it.

const qrImageUrl = (checkpointId: string) => `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${checkpointId}`;

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

export const printQRCode = (checkpointId: string, checkpointName: string, guardNames: string[]) => {
    const names = guardNames.join(', ') || 'None assigned';
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    printWindow.document.write(`
        <html>
            <head>
            <title>Print QR - ${escapeHtml(checkpointName)}</title>
            <style>
                body { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; font-family: sans-serif; }
                .qr-container { border: 2px solid #000; padding: 30px; border-radius: 10px; text-align: center; max-width: 350px; }
                h2 { margin-bottom: 5px; text-transform: uppercase; letter-spacing: 1px; }
                p { margin-top: 0; color: #555; }
                .guards-box { margin-top: 20px; padding-top: 15px; border-top: 2px dashed #ccc; font-weight: bold; font-size: 14px; color: #000; }
                .guard-names { font-weight: normal; font-size: 16px; color: #333; margin-top: 5px; display: block; line-height: 1.4; }
            </style>
            </head>
            <body>
            <div class="qr-container">
                <h2>EAGLE EYE SECURITY</h2>
                <p style="font-size: 18px; font-weight: bold; color: #000; margin-bottom: 20px;">${escapeHtml(checkpointName)}</p>
                <img src="${qrImageUrl(checkpointId)}" alt="QR" />
                <p style="font-size: 10px; margin-top: 10px; font-family: monospace;">ID: ${checkpointId}</p>
                <div class="guards-box">
                    Authorized Personnel:<br/>
                    <span class="guard-names">${escapeHtml(names)}</span>
                </div>
            </div>
            <script>
                window.onload = () => { setTimeout(() => { window.print(); window.close(); }, 500); }
            </script>
            </body>
        </html>
    `);
    printWindow.document.close();
};

export const downloadQRCode = (checkpointId: string, checkpointName: string, guardNames: string[]) => {
    const names = guardNames.join(', ') || 'None assigned';
    const canvas = document.createElement('canvas');
    canvas.width = 400;
    canvas.height = 550;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#000000';
    ctx.textAlign = 'center';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('EAGLE EYE SECURITY', 200, 50);
    ctx.font = '18px sans-serif';
    ctx.fillText(`Checkpoint: ${checkpointName}`, 200, 85);

    const img = new Image();
    img.crossOrigin = 'Anonymous';
    img.src = qrImageUrl(checkpointId);
    img.onload = () => {
        ctx.drawImage(img, 75, 110, 250, 250);

        ctx.font = '12px monospace';
        ctx.fillStyle = '#666666';
        ctx.fillText(`ID: ${checkpointId}`, 200, 390);

        ctx.fillStyle = '#000000';
        ctx.font = 'bold 16px sans-serif';
        ctx.fillText('Authorized Personnel:', 200, 430);

        ctx.font = '16px sans-serif';
        ctx.fillStyle = '#333333';
        const words = names.split(', ');
        let line = '';
        let y = 460;
        for (let n = 0; n < words.length; n++) {
            const testLine = line + words[n] + (n < words.length - 1 ? ', ' : '');
            if (ctx.measureText(testLine).width > 340 && n > 0) {
                ctx.fillText(line, 200, y);
                line = words[n] + (n < words.length - 1 ? ', ' : '');
                y += 25;
            } else {
                line = testLine;
            }
        }
        ctx.fillText(line, 200, y);

        const link = document.createElement('a');
        link.download = `EES_QR_${checkpointName.replace(/\s+/g, '_')}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
    };
};
