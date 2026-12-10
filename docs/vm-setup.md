# Create the VM (VirtualBox)

The whole project runs inside one Debian VM. Ansible runs on the host (the laptop) and deploys to the VM with SSH.

The VM has **one network adapter (NAT)**. It gives internet to the VM, and VirtualBox
**port forwarding** lets the laptop reach the VM: a port on the laptop (`localhost`) is sent to a port of the VM.

```
Laptop (host)                                     VirtualBox VM (Debian 13, NAT)
  ansible-playbook deploy.yml  -- localhost:2222 -->  :22   SSH
  browser                      -- localhost:8443 -->  :443  app (HTTPS)
  browser                      -- localhost:3000 -->  :3000 Grafana
  browser                      -- localhost:8080 -->  :8080 Jenkins
  browser                      -- localhost:9000 -->  :9000 SonarQube
```

## 1. Download Debian

Download **Debian 13 "trixie"**, the small netinst `.iso` for 64-bit PC (amd64): https://www.debian.org/download

The file is named like `debian-13.x.x-amd64-netinst.iso`.

## 2. Create the VM

1. **New**:
   - Name: `travel-plan-vm`
   - ISO Image: the Debian `netinst.iso` (VirtualBox detects Type `Linux`, Version `Debian (64-bit)`)
   - Check **Skip Unattended Installation**
2. Hardware: **Memory 10240 MB** (10 GB), **4 CPUs**.
3. Hard disk: **50 GB** (it only uses the space it needs).
4. **Finish**.
5. VM **Settings** → **Network** → **Adapter 1**: Attached to `NAT` (the default). No other adapter.
6. Still in **Adapter 1**: **Advanced** → **Port Forwarding**. Add these rules with the **+** button
   (leave Host IP and Guest IP empty):

   | Name | Protocol | Host Port | Guest Port |
   |---|---|---|---|
   | ssh | TCP | 2222 | 22 |
   | https | TCP | 8443 | 443 |
   | grafana | TCP | 3000 | 3000 |
   | jenkins | TCP | 8080 | 8080 |
   | sonarqube | TCP | 9000 | 9000 |

   Host ports under 1024 (like 22 or 443) need root on the laptop, so we use 2222 and 8443.
   You can add the rules later too, even when the VM is running.

   Same thing from the terminal (VM stopped):
   ```bash
   VBoxManage modifyvm travel-plan-vm --natpf1 "ssh,tcp,,2222,,22"
   VBoxManage modifyvm travel-plan-vm --natpf1 "https,tcp,,8443,,443"
   VBoxManage modifyvm travel-plan-vm --natpf1 "grafana,tcp,,3000,,3000"
   VBoxManage modifyvm travel-plan-vm --natpf1 "jenkins,tcp,,8080,,8080"
   VBoxManage modifyvm travel-plan-vm --natpf1 "sonarqube,tcp,,9000,,9000"
   ```

## 3. Install Debian in the VM

Start the VM and choose **Install** (or **Graphical install**). The important screens:

1. **Language / Location / Keyboard**: choose what you want.
2. **Configure the network**: nothing to do, the NAT card (`enp0s3`) gets internet automatically (DHCP).
3. **Hostname**: `travel-plan-vm`. **Domain name**: leave empty.
4. **Root password**: leave it **empty** (press Continue twice). Then root login is disabled and your user can use `sudo`. Ansible needs `sudo`.
5. **User**:
   - Full name: `Hamza`
   - Username: `hamza`
   - Password: choose one (Ansible asks for it as the "BECOME password")
6. **Partition disks**: **Guided - use entire disk** → the 50 GB disk → **All files in one partition** → **Finish partitioning and write changes to disk** → **Yes**.
7. **Package manager**: choose a mirror country, `deb.debian.org`, HTTP proxy empty. Popularity contest: **No**.
8. **Software selection**: uncheck **Debian desktop environment** and **GNOME**. Check only **SSH server** and **standard system utilities**.
9. **GRUB boot loader**: **Yes**, install on `/dev/sda`.
10. **Continue** to reboot.

## 4. Connect from the laptop with an SSH key

On the **laptop**:

```bash
# Make a key (press Enter 3 times). Skip this if ~/.ssh/id_ed25519 already exists.
ssh-keygen -t ed25519

# Copy the key to the VM (asks for the hamza password one time).
# -p 2222 = the forwarded port, it goes to port 22 of the VM
ssh-copy-id -p 2222 hamza@localhost

# Test: must connect WITHOUT asking for a password
ssh -p 2222 hamza@localhost "hostname && free -h"
```

If you see `Connection refused`: check the `ssh` port forwarding rule (step 2) and that the VM is started.

## 5. Install Ansible on the laptop (no root needed)

```bash
python3 -m venv ~/ansible-venv
~/ansible-venv/bin/pip install "ansible==9.2.0"

# Add the venv to PATH in your shell's rc file (~/.zshrc for zsh, ~/.bashrc for bash).
# Safe to re-run: the line is only added if it isn't already there.
RC=~/.$(basename "$SHELL")rc
grep -q 'ansible-venv/bin' "$RC" || echo 'export PATH="$HOME/ansible-venv/bin:$PATH"' >> "$RC"
export PATH="$HOME/ansible-venv/bin:$PATH"
ansible --version
```

Don't `source ~/.bashrc` from zsh. It runs bash-only commands such as `shopt` and breaks the current prompt.

We use **9.2.0** everywhere, the same version as `sudo apt install ansible` on Ubuntu 24.04.

## 6. Deploy

See the **Deploy with Ansible** part of the main `README.md`.
