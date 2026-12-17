// Screenshot viewer for technical learning notes. Add future images with
// data-practice-image and data-caption attributes to reuse the same viewer.
(() => {
    const dialog = document.getElementById('practiceViewer');
    if (!dialog) return;
    const image = dialog.querySelector('img');
    const caption = dialog.querySelector('figcaption');
    document.querySelectorAll('[data-practice-image]').forEach(button => {
        button.addEventListener('click', () => {
            image.src = button.dataset.practiceImage;
            image.alt = button.querySelector('img').alt;
            caption.textContent = button.dataset.caption;
            dialog.showModal();
        });
    });
    dialog.querySelector('button').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
        if (event.target === dialog) dialog.close();
    });
})();
