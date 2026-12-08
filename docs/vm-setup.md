# Create the VM (VirtualBox)

The whole project runs inside one Ubuntu VM. Ansible runs on the host (the laptop) and deploys to the VM with SSH.

```
Laptop (host)                               VirtualBox VM (Ubuntu Server 24.04)
  ansible-playbook deploy.yml  ---SSH--->   Docker + all containers
  browser  ------------------------------>  http://192.168.56.10
```

## 1. Download Ubuntu Server

Download **Ubuntu Server 24.04 LTS** (the `.iso` file): https://ubuntu.com/download/server

## 2. Create the host-only network (one time)

This network lets the laptop talk to the VM with a fixed IP.

1. VirtualBox → **File** → **Tools** → **Network Manager**.
2. Tab **Host-only Networks** → **Create**. You get `vboxnet0` with the IP `192.168.56.1`.

## 3. Create the VM

1. **New**:
   - Name: `travel-plan-vm`
   - ISO Image: the Ubuntu Server `.iso`
   - Check **Skip Unattended Installation**
2. Hardware: **Memory 10240 MB** (10 GB), **4 CPUs**.
3. Hard disk: **50 GB** (it only uses the space it needs).
4. **Finish**.
5. VM **Settings** → **Network**:
   - **Adapter 1**: `NAT` (gives internet to the VM)
   - **Adapter 2**: check **Enable**, Attached to `Host-only Adapter`, Name `vboxnet0`

## 4. Install Ubuntu in the VM

Start the VM and follow the installer. The important screens:

1. **Network**: you see 2 interfaces. Choose the second one (`enp0s8`) → **Edit IPv4** → **Manual**:
   - Subnet: `192.168.56.0/24`
   - Address: `192.168.56.10`
   - Gateway, Name servers, Search domains: leave empty
2. **Profile**:
   - Your name: `devops`
   - Server name: `travel-plan-vm`
   - Username: `devops`
   - Password: choose one (Ansible asks for it as the "BECOME password")
3. **SSH**: check **Install OpenSSH server**.
4. Do not select any extra snaps. Finish and **reboot**.

## 5. Connect from the laptop with an SSH key

On the **laptop**:

```bash
# Make a key (press Enter 3 times). Skip this if ~/.ssh/id_ed25519 already exists.
ssh-keygen -t ed25519

# Copy the key to the VM (asks for the devops password one time)
ssh-copy-id devops@192.168.56.10

# Test: must connect WITHOUT asking for a password
ssh devops@192.168.56.10 "hostname && free -h"
```

## 6. Install Ansible on the laptop (no root needed)

```bash
python3 -m venv ~/ansible-venv
~/ansible-venv/bin/pip install "ansible==9.2.0"
echo 'export PATH="$HOME/ansible-venv/bin:$PATH"' >> ~/.bashrc
source ~/.bashrc
ansible --version
```

We use **9.2.0** everywhere, the same version as `sudo apt install ansible` on Ubuntu 24.04.

## 7. Deploy

See the **Deploy with Ansible** part of the main `README.md`.
