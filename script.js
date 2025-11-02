class MusicPlayer {
    constructor() {
        this.audio = new Audio();
        this.isPlaying = false;
        this.currentTrack = null;
        this.duration = 0;
        this.loopStart = 0;
        this.loopEnd = 0;
        this.isLoopSet = false;
        
        // DOM Elements
        this.audioFile = document.getElementById('audioFile');
        this.playPauseBtn = document.getElementById('playPauseBtn');
        this.previousBtn = document.getElementById('previousBtn');
        this.nextBtn = document.getElementById('nextBtn');
        this.trackTitle = document.getElementById('trackTitle');
        this.trackTime = document.getElementById('trackTime');
        this.sliderTrack = document.getElementById('sliderTrack');
        this.sliderProgress = document.getElementById('sliderProgress');
        this.loopZone = document.getElementById('loopZone');
        this.startHandle = document.getElementById('startHandle');
        this.endHandle = document.getElementById('endHandle');
        this.currentHandle = document.getElementById('currentHandle');
        this.startTime = document.getElementById('startTime');
        this.endTime = document.getElementById('endTime');
        this.resetLoopBtn = document.getElementById('resetLoopBtn');
        this.thumbnail = document.getElementById('thumbnail');
        
        // Dragging state
        this.dragging = null;
        
        this.init();
    }
    
    init() {
        // File input handler
        this.audioFile.addEventListener('change', (e) => this.loadTrack(e));
        
        // Playback controls
        this.playPauseBtn.addEventListener('click', () => this.togglePlayPause());
        this.previousBtn.addEventListener('click', () => this.previousTrack());
        this.nextBtn.addEventListener('click', () => this.nextTrack());
        
        // Slider interactions
        this.sliderTrack.addEventListener('click', (e) => this.handleSliderClick(e));
        
        // Loop handles
        this.startHandle.addEventListener('mousedown', (e) => this.startDrag(e, 'start'));
        this.endHandle.addEventListener('mousedown', (e) => this.startDrag(e, 'end'));
        
        // Reset loop button
        this.resetLoopBtn.addEventListener('click', () => this.resetLoop());
        
        // Audio event listeners
        this.audio.addEventListener('loadedmetadata', () => this.onMetadataLoaded());
        this.audio.addEventListener('timeupdate', () => this.onTimeUpdate());
        this.audio.addEventListener('ended', () => this.onTrackEnd());
        this.audio.addEventListener('play', () => this.onPlay());
        this.audio.addEventListener('pause', () => this.onPause());
        
        // Global mouse events for dragging
        document.addEventListener('mousemove', (e) => this.onDrag(e));
        document.addEventListener('mouseup', () => this.stopDrag());
        
        // Initialize UI
        this.updateUI();
    }
    
    loadTrack(event) {
        const file = event.target.files[0];
        if (!file) return;
        
        this.currentTrack = file;
        const url = URL.createObjectURL(file);
        this.audio.src = url;
        
        this.trackTitle.textContent = file.name.replace(/\.[^/.]+$/, '');
        this.isLoopSet = false;
        this.loopStart = 0;
        this.loopEnd = 0;
        
        // Load thumbnail if available
        this.loadThumbnail(file);
    }
    
    loadThumbnail(file) {
        // Try to extract thumbnail from audio file metadata
        // For now, just show placeholder
        this.thumbnail.innerHTML = `
            <div class="thumbnail-placeholder">
                <svg width="100" height="100" viewBox="0 0 100 100" fill="none">
                    <rect width="100" height="100" fill="#f0f0f0"/>
                    <path d="M40 30L70 50L40 70V30Z" fill="#ccc"/>
                </svg>
            </div>
        `;
    }
    
    onMetadataLoaded() {
        this.duration = this.audio.duration;
        if (!this.isLoopSet) {
            this.loopEnd = this.duration;
        }
        this.updateUI();
    }
    
    togglePlayPause() {
        if (!this.currentTrack) {
            this.audioFile.click();
            return;
        }
        
        if (this.isPlaying) {
            this.audio.pause();
        } else {
            this.play();
        }
    }
    
    play() {
        if (this.isLoopSet && this.audio.currentTime < this.loopStart) {
            this.audio.currentTime = this.loopStart;
        }
        this.audio.play();
    }
    
    pause() {
        this.audio.pause();
    }
    
    onPlay() {
        this.isPlaying = true;
        this.updatePlayButton();
    }
    
    onPause() {
        this.isPlaying = false;
        this.updatePlayButton();
    }
    
    updatePlayButton() {
        const playIcon = this.playPauseBtn.querySelector('.play-icon');
        const pauseIcon = this.playPauseBtn.querySelector('.pause-icon');
        
        if (this.isPlaying) {
            playIcon.style.display = 'none';
            pauseIcon.style.display = 'block';
        } else {
            playIcon.style.display = 'block';
            pauseIcon.style.display = 'none';
        }
    }
    
    previousTrack() {
        // For single track player, restart current track
        if (this.currentTrack) {
            this.audio.currentTime = 0;
            if (this.isLoopSet) {
                this.audio.currentTime = this.loopStart;
            }
        }
    }
    
    nextTrack() {
        // For single track player, go to end or loop start
        if (this.currentTrack) {
            if (this.isLoopSet) {
                this.audio.currentTime = this.loopStart;
            } else {
                this.audio.currentTime = this.duration;
            }
        }
    }
    
    onTimeUpdate() {
        const currentTime = this.audio.currentTime;
        
        // Check if we've reached the loop end point
        if (this.isLoopSet && currentTime >= this.loopEnd) {
            this.audio.currentTime = this.loopStart;
        }
        
        this.updateUI();
    }
    
    onTrackEnd() {
        if (this.isLoopSet) {
            this.audio.currentTime = this.loopStart;
            this.audio.play();
        }
    }
    
    handleSliderClick(e) {
        if (!this.duration) return;
        
        const rect = this.sliderTrack.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const percentage = Math.max(0, Math.min(1, clickX / rect.width));
        const time = percentage * this.duration;
        
        // Set loop points
        if (!this.isLoopSet) {
            // First click sets start, second click sets end
            if (this.loopStart === 0) {
                this.loopStart = time;
                this.loopEnd = Math.max(this.loopStart + 1, this.duration);
                this.isLoopSet = true;
            }
        } else {
            // If click is closer to start handle, update start; otherwise update end
            const startDist = Math.abs(time - this.loopStart);
            const endDist = Math.abs(time - this.loopEnd);
            
            if (startDist < endDist && time < this.loopEnd) {
                this.loopStart = Math.max(0, Math.min(time, this.loopEnd - 0.1));
            } else if (time > this.loopStart) {
                this.loopEnd = Math.min(this.duration, Math.max(time, this.loopStart + 0.1));
            }
        }
        
        this.updateUI();
    }
    
    startDrag(e, handle) {
        if (!this.duration) return;
        
        e.preventDefault();
        e.stopPropagation();
        this.dragging = handle;
    }
    
    onDrag(e) {
        if (!this.dragging || !this.duration) return;
        
        const rect = this.sliderTrack.getBoundingClientRect();
        const dragX = e.clientX - rect.left;
        const percentage = Math.max(0, Math.min(1, dragX / rect.width));
        const time = percentage * this.duration;
        
        if (this.dragging === 'start') {
            this.loopStart = Math.max(0, Math.min(time, this.loopEnd - 0.1));
            if (!this.isLoopSet) {
                this.isLoopSet = true;
            }
        } else if (this.dragging === 'end') {
            this.loopEnd = Math.min(this.duration, Math.max(time, this.loopStart + 0.1));
            if (!this.isLoopSet) {
                this.isLoopSet = true;
            }
        }
        
        this.updateUI();
    }
    
    stopDrag() {
        this.dragging = null;
    }
    
    resetLoop() {
        this.isLoopSet = false;
        this.loopStart = 0;
        this.loopEnd = this.duration || 0;
        this.updateUI();
    }
    
    updateUI() {
        // Update time display
        const current = this.audio.currentTime || 0;
        const duration = this.duration || 0;
        this.trackTime.textContent = `${this.formatTime(current)} / ${this.formatTime(duration)}`;
        
        // Update slider progress
        if (this.duration) {
            const progress = (current / this.duration) * 100;
            this.sliderProgress.style.width = `${progress}%`;
            
            // Update current handle position
            this.currentHandle.style.left = `${progress}%`;
            
            // Update loop zone
            if (this.isLoopSet) {
                const startPercent = (this.loopStart / this.duration) * 100;
                const endPercent = (this.loopEnd / this.duration) * 100;
                const width = endPercent - startPercent;
                
                this.loopZone.style.left = `${startPercent}%`;
                this.loopZone.style.width = `${width}%`;
                this.loopZone.style.display = 'block';
                
                this.startHandle.style.left = `${startPercent}%`;
                this.endHandle.style.left = `${endPercent}%`;
                this.startHandle.style.display = 'block';
                this.endHandle.style.display = 'block';
            } else {
                this.loopZone.style.display = 'none';
                this.startHandle.style.display = 'none';
                this.endHandle.style.display = 'none';
            }
        } else {
            this.sliderProgress.style.width = '0%';
            this.currentHandle.style.left = '0%';
            this.loopZone.style.display = 'none';
            this.startHandle.style.display = 'none';
            this.endHandle.style.display = 'none';
        }
        
        // Update loop time labels
        this.startTime.textContent = this.formatTime(this.loopStart);
        this.endTime.textContent = this.formatTime(this.loopEnd);
    }
    
    formatTime(seconds) {
        if (!seconds || isNaN(seconds)) return '00:00';
        
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
}

// Initialize the music player when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new MusicPlayer();
});
