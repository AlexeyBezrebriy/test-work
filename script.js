class InteractiveTextEditor {
  constructor(options) {
    this.textInput = document.getElementById(options.textInputId)
    this.addButton = document.getElementById(options.addButtonId)
    this.textDisplay = document.getElementById(options.textDisplayId)
    this.selectionRectangle = document.getElementById(options.selectionRectangleId)
    this.dropIndicator = document.getElementById(options.dropIndicatorId)

    this.selectedCharacters = new Set()
    this.isSelecting = false
    this.isDragging = false
    this.selectionStart = { x: 0, y: 0 }
    this.draggedElements = []
    this.dragOffset = { x: 0, y: 0 }

    this.handleSelectionMove = this.handleSelectionMove.bind(this)
    this.handleSelectionEnd = this.handleSelectionEnd.bind(this)
    this.handleDragMove = this.handleDragMove.bind(this)
    this.handleDragEnd = this.handleDragEnd.bind(this)

    this.bindInitialEvents()
    this.init()
  }

  init() {
    this.textInput.value = 'Перетягніть мене!'
    this.addText()
  }

  bindInitialEvents() {
    this.addButton.addEventListener('click', () => this.addText())
    this.textInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.addText()
    })

    this.textDisplay.addEventListener('mousedown', (e) => this.handleAreaMouseDown(e))

    document.addEventListener('click', (e) => {
      if (!this.textDisplay.contains(e.target)) {
        this.clearSelection()
      }
    })
  }

  addText() {
    const text = this.textInput.value.trim()
    if (!text) return

    this.textDisplay.innerHTML = ''
    this.selectedCharacters.clear()

    for (let i = 0; i < text.length; i++) {
      const char = text[i]
      const charElement = document.createElement('span')
      charElement.className = 'character'
      charElement.textContent = char
      charElement.dataset.index = i

      if (char === ' ') {
        charElement.classList.add('space-char')
      }

      this.textDisplay.appendChild(charElement)
    }

    this.attachCharacterEvents()
  }

  attachCharacterEvents() {
    const characters = this.textDisplay.querySelectorAll('.character')
    characters.forEach((char) => {
      char.addEventListener('mousedown', (e) => this.handleCharacterMouseDown(e))
      char.addEventListener('click', (e) => this.handleCharacterClick(e))
    })
  }

  handleCharacterClick(e) {
    e.stopPropagation()
    const character = e.target

    if (e.ctrlKey || e.metaKey) {
      this.toggleCharacterSelection(character)
    } else {
      this.clearSelection()
      this.selectCharacter(character)
    }
  }

  selectCharacter(element) {
    element.classList.add('selected')
    this.selectedCharacters.add(element)
  }

  toggleCharacterSelection(element) {
    if (this.selectedCharacters.has(element)) {
      element.classList.remove('selected')
      this.selectedCharacters.delete(element)
    } else {
      this.selectCharacter(element)
    }
  }

  clearSelection() {
    this.selectedCharacters.forEach((char) => char.classList.remove('selected'))
    this.selectedCharacters.clear()
  }

  handleAreaMouseDown(e) {
    if (e.target !== this.textDisplay) return

    const containerRect = this.textDisplay.parentElement.getBoundingClientRect()
    this.isSelecting = true
    this.selectionStart.x = e.clientX - containerRect.left
    this.selectionStart.y = e.clientY - containerRect.top

    Object.assign(this.selectionRectangle.style, {
      display: 'block',
      left: `${this.selectionStart.x}px`,
      top: `${this.selectionStart.y}px`,
      width: '0px',
      height: '0px',
    })

    if (!e.ctrlKey && !e.metaKey) {
      this.clearSelection()
    }

    document.addEventListener('mousemove', this.handleSelectionMove)
    document.addEventListener('mouseup', this.handleSelectionEnd)
  }

  handleSelectionMove(e) {
    if (!this.isSelecting) return

    const containerRect = this.textDisplay.parentElement.getBoundingClientRect()
    const currentX = e.clientX - containerRect.left
    const currentY = e.clientY - containerRect.top

    const left = Math.min(this.selectionStart.x, currentX)
    const top = Math.min(this.selectionStart.y, currentY)
    const width = Math.abs(currentX - this.selectionStart.x)
    const height = Math.abs(currentY - this.selectionStart.y)

    Object.assign(this.selectionRectangle.style, {
      left: `${left}px`,
      top: `${top}px`,
      width: `${width}px`,
      height: `${height}px`,
    })
  }

  handleSelectionEnd() {
    if (this.isSelecting) {
      const selectionRect = this.selectionRectangle.getBoundingClientRect()
      const characters = this.textDisplay.querySelectorAll('.character')

      characters.forEach((char) => {
        const charRect = char.getBoundingClientRect()
        if (this.isElementInSelection(charRect, selectionRect)) {
          this.selectCharacter(char)
        }
      })

      this.selectionRectangle.style.display = 'none'
      this.isSelecting = false
    }

    document.removeEventListener('mousemove', this.handleSelectionMove)
    document.removeEventListener('mouseup', this.handleSelectionEnd)
  }

  isElementInSelection(elementRect, selectionRect) {
    return !(
      elementRect.right < selectionRect.left ||
      elementRect.left > selectionRect.right ||
      elementRect.bottom < selectionRect.top ||
      elementRect.top > selectionRect.bottom
    )
  }

  handleCharacterMouseDown(e) {
    if (e.button !== 0) return

    const character = e.target

    if (!character.classList.contains('selected')) {
      if (!e.ctrlKey && !e.metaKey) {
        this.clearSelection()
      }
      this.selectCharacter(character)
    }

    this.draggedElements = Array.from(this.selectedCharacters)
    if (this.draggedElements.length > 0) {
      const rect = character.getBoundingClientRect()
      this.dragOffset.x = e.clientX - rect.left
      this.dragOffset.y = e.clientY - rect.top

      document.addEventListener('mousemove', this.handleDragMove)
      document.addEventListener('mouseup', this.handleDragEnd)

      setTimeout(() => {
        this.isDragging = true
        this.draggedElements.forEach((el) => el.classList.add('dragging'))
      }, 3)
    }
  }

  handleDragMove(e) {
    if (!this.isDragging || this.draggedElements.length === 0) return

    const mainElement = this.draggedElements[0]
    const containerRect = this.textDisplay.getBoundingClientRect()

    mainElement.style.left = `${e.clientX - containerRect.left - this.dragOffset.x}px`
    mainElement.style.top = `${e.clientY - containerRect.top - this.dragOffset.y}px`

    this.draggedElements.forEach((el) => (el.style.pointerEvents = 'none'))
    const targetElement = this.findDropTarget(e.clientX, e.clientY)
    this.draggedElements.forEach((el) => (el.style.pointerEvents = ''))

    if (targetElement && !this.draggedElements.includes(targetElement)) {
      this.showDropIndicator(targetElement)
    } else {
      this.hideDropIndicator()
    }
  }

  handleDragEnd(e) {
    document.removeEventListener('mousemove', this.handleDragMove)
    document.removeEventListener('mouseup', this.handleDragEnd)

    if (this.isDragging) {
      this.draggedElements.forEach((el) => (el.style.pointerEvents = 'none'))
      const targetElement = this.findDropTarget(e.clientX, e.clientY)
      this.draggedElements.forEach((el) => (el.style.pointerEvents = ''))

      if (targetElement && !this.draggedElements.includes(targetElement)) {
        if (this.draggedElements.length === 1) {
          this.swapCharacters(this.draggedElements[0], targetElement)
        } else {
          this.moveCharactersToPosition(this.draggedElements, targetElement)
        }
      }

      this.draggedElements.forEach((el) => {
        el.classList.remove('dragging')
        Object.assign(el.style, { left: '', top: '', pointerEvents: '' })
      })
    }

    this.isDragging = false
    this.draggedElements = []
    this.hideDropIndicator()
  }

  findDropTarget(x, y) {
    const characters = Array.from(this.textDisplay.querySelectorAll('.character'))
    for (const char of characters) {
      const rect = char.getBoundingClientRect()
      if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
        return char
      }
    }
    return null
  }

  showDropIndicator(targetElement) {
    const rect = targetElement.getBoundingClientRect()
    const containerRect = this.textDisplay.parentElement.getBoundingClientRect()

    Object.assign(this.dropIndicator.style, {
      display: 'block',
      left: `${rect.left - containerRect.left}px`,
      top: `${rect.top - containerRect.top + 5}px`,
    })
  }

  hideDropIndicator() {
    this.dropIndicator.style.display = 'none'
  }

  swapCharacters(char1, char2) {
    const tempText = char1.textContent
    char1.textContent = char2.textContent
    char2.textContent = tempText

    const char1HadSpace = char1.classList.contains('space-char')
    const char2HadSpace = char2.classList.contains('space-char')

    char1.classList.toggle('space-char', char2HadSpace)
    char2.classList.toggle('space-char', char1HadSpace)
  }

  moveCharactersToPosition(characters, targetElement) {
    const allChildren = Array.from(this.textDisplay.children)
    const targetIndex = allChildren.indexOf(targetElement)

    const firstDraggedIndex = allChildren.indexOf(characters[0])
    const insertAfter = firstDraggedIndex < targetIndex

    const fragment = document.createDocumentFragment()
    characters.forEach((char) => fragment.appendChild(char))

    if (insertAfter) {
      const nextSibling = targetElement.nextSibling
      if (nextSibling) {
        this.textDisplay.insertBefore(fragment, nextSibling)
      } else {
        this.textDisplay.appendChild(fragment)
      }
    } else {
      this.textDisplay.insertBefore(fragment, targetElement)
    }

    this.clearSelection()
    characters.forEach((char) => this.selectCharacter(char))
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new InteractiveTextEditor({
    textInputId: 'textInput',
    addButtonId: 'addButton',
    textDisplayId: 'textDisplay',
    selectionRectangleId: 'selectionRectangle',
    dropIndicatorId: 'dropIndicator',
  })
})
